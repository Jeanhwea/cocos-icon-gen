import { readFile } from 'node:fs/promises';
import type { Sharp } from 'sharp';
import type { IconSource } from '../types.js';

export async function readSource(source: IconSource): Promise<Uint8Array> {
  if (source instanceof Uint8Array && source.byteLength > 0) return source;
  if (typeof source !== 'string' || !source) {
    throw new TypeError('Expected an image path or non-empty image bytes');
  }
  try {
    return await readFile(source);
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      throw new Error(`Source image not found: ${source}`, { cause: error });
    }
    throw error;
  }
}

export type RenderPng = (size: number) => Promise<Buffer>;

// Cache the pending render too, so concurrent requests for the same size share one resize.
export function createPngRenderer(resize: (size: number) => Sharp): RenderPng {
  const cache = new Map<number, Promise<Buffer>>();
  return (size) => {
    let png = cache.get(size);
    if (!png) {
      png = resize(size).png().toBuffer();
      cache.set(size, png);
    }
    return png;
  };
}
