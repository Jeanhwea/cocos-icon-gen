import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export async function seed(...paths: string[]) {
  for (const path of paths) {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, 'original');
  }
}
