import { readFile } from 'node:fs/promises';
import type { Sharp } from 'sharp';

export async function readSource(sourcePath: string): Promise<Buffer> {
  try {
    return await readFile(sourcePath);
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      throw new Error(`Source image not found: ${sourcePath}`, { cause: error });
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
