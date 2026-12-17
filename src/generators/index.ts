import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import sharp from 'sharp';
import { createPngRenderer, readSource } from '../utils/image.js';
import { IOS_OUTPUT, writeIosIcons } from './ios.js';
import { MAC_OUTPUT, createIcns, validateMacSource } from './mac.js';
import { WIN_OUTPUT, createIco } from './win.js';

interface IconOutputs {
  ios?: string;
  mac?: string;
  win?: string;
}

async function writeIcon(path: string, data: Buffer, format: string): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, data);
  console.log(`Generated: ${path} (multi-resolution ${format})`);
}

export async function generateIcons(
  sourcePath: string,
  { ios, mac, win }: IconOutputs,
): Promise<void> {
  const source = await readSource(sourcePath);
  // Check the most restrictive platform before writing any files.
  if (mac !== undefined) await validateMacSource(source);
  if (ios !== undefined) await writeIosIcons(source, ios);

  const render = createPngRenderer((size) => sharp(source).resize(size, size));
  if (mac !== undefined) await writeIcon(mac, await createIcns(render), 'ICNS');
  if (win !== undefined) await writeIcon(win, await createIco(render), 'ICO');
}

export function genIosIcons(sourcePath: string, outDir = IOS_OUTPUT): Promise<void> {
  return generateIcons(sourcePath, { ios: outDir });
}

export function genMacIcon(sourcePath: string, outFile = MAC_OUTPUT): Promise<void> {
  return generateIcons(sourcePath, { mac: outFile });
}

export function genWinIcon(sourcePath: string, outFile = WIN_OUTPUT): Promise<void> {
  return generateIcons(sourcePath, { win: outFile });
}
