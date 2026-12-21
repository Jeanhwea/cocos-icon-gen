import { readFile } from 'node:fs/promises';
import sharp, { type Sharp } from 'sharp';
import type { IconSource } from '../types.js';

export async function readSource(source: IconSource): Promise<Uint8Array> {
  if (source instanceof Uint8Array && source.byteLength) return source;
  if (typeof source !== 'string' || !source) {
    throw new TypeError('Expected an image path or non-empty image bytes');
  }
  try {
    return await readFile(source);
  } catch (cause) {
    if (cause instanceof Error && 'code' in cause && cause.code === 'ENOENT') {
      throw new Error(`Source image not found: ${source}`, { cause });
    }
    throw cause;
  }
}

export type RenderPng = (size: number) => Promise<Buffer>;

// Cache promises, including in-flight work. A renderer belongs to one source and fit.
export function createPngRenderer(resize: (size: number) => Sharp): RenderPng {
  const images = new Map<number, Promise<Buffer>>();
  return (size) => {
    const cached = images.get(size);
    if (cached) return cached;
    const pending = resize(size).png().toBuffer();
    images.set(size, pending);
    return pending;
  };
}

export function renderIcons(source: Uint8Array, fit: 'fill' | 'cover'): RenderPng {
  return createPngRenderer((size) => {
    const image = sharp(source).resize(size, size, { fit });
    if (fit === 'cover') return image;
    // The iOS App Store icon must be opaque.
    return size === 1024 ? image.flatten({ background: 'white' }) : image.ensureAlpha();
  });
}
