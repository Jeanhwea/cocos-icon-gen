import { readFile } from 'node:fs/promises';
import sharp, { type Sharp } from 'sharp';
import type { IconSource } from '../types.js';

export async function readSource(source: IconSource): Promise<Uint8Array> {
  if (typeof source === 'string' && source.length > 0) {
    try {
      return await readFile(source);
    } catch (cause) {
      if ((cause as NodeJS.ErrnoException).code !== 'ENOENT') throw cause;
      throw new Error(`Source image not found: ${source}`, { cause });
    }
  }
  if (source instanceof Uint8Array && source.byteLength) return source;
  throw new TypeError('Expected an image path or non-empty image bytes');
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
    return fit === 'fill' ? image.ensureAlpha() : image;
  });
}
