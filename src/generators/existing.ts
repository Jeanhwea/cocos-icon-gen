import { constants, lstatSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { IconOutputs } from '../layout.js';
import type { IconInfo } from '../types.js';
import { ANDROID_ICONS } from './android.js';
import { IOS_ICONS } from './ios.js';

export function isFile(path: string): boolean {
  return lstatSync(path, { throwIfNoEntry: false })?.isFile() ?? false;
}

function existingPngs(dir: string | undefined, icons: IconInfo[]) {
  if (dir === undefined) return [];
  return icons
    .map(({ filename, size }) => ({ path: join(dir, filename), filename, size }))
    .filter(({ path }) => isFile(path));
}

export function scanIcons(targets: IconOutputs) {
  return {
    ios: existingPngs(targets.ios, IOS_ICONS),
    android: existingPngs(targets.android, ANDROID_ICONS),
    mac: targets.mac && isFile(targets.mac) ? targets.mac : undefined,
    win: targets.win && isFile(targets.win) ? targets.win : undefined,
  };
}

// Omit O_CREAT so a file removed between scanning and writing stays absent.
export async function overwrite(path: string, data: Buffer): Promise<boolean> {
  const flag = constants.O_WRONLY | constants.O_TRUNC | constants.O_NOFOLLOW;
  try {
    await writeFile(path, data, { flag });
    return true;
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return false;
    throw error;
  }
}
