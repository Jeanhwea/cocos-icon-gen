import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import sharp from 'sharp';
import { IOS_OUTPUT, MAC_OUTPUT, WIN_OUTPUT, resolveOutputs, type IconOutputs } from '../layout.js';
import type { GeneratedIcons, GenerateIconsOptions, IconSource } from '../types.js';
import { createPngRenderer, readSource } from '../utils/image.js';
import { writeIosIcons } from './ios.js';
import { createIcns, validateMacSource } from './mac.js';
import { createIco } from './win.js';

/**
 * Generate icons in the Cocos project layout and return the files written.
 * @example await generateIcons('logo.png', { outDir: './game', platforms: ['ios', 'win'] })
 */
export async function generateIcons(
  source: IconSource,
  options: GenerateIconsOptions = {},
): Promise<GeneratedIcons> {
  return writeIcons(source, resolveOutputs(options));
}

async function writeIcon(path: string, data: Buffer): Promise<string> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, data);
  return path;
}

async function writeIcons(
  input: IconSource,
  { ios, mac, win }: IconOutputs,
): Promise<GeneratedIcons> {
  const source = await readSource(input);
  // Check the most restrictive platform before writing any files.
  if (mac !== undefined) await validateMacSource(source);

  const files: GeneratedIcons = {};
  if (ios !== undefined) files.ios = await writeIosIcons(source, ios);
  if (mac !== undefined || win !== undefined) {
    const render = createPngRenderer((size) => sharp(source).resize(size, size));
    if (mac !== undefined) files.mac = await writeIcon(mac, await createIcns(render));
    if (win !== undefined) files.win = await writeIcon(win, await createIco(render));
  }
  return files;
}

export async function genIosIcons(source: IconSource, outDir = IOS_OUTPUT): Promise<void> {
  await writeIcons(source, { ios: outDir });
}

export async function genMacIcon(source: IconSource, outFile = MAC_OUTPUT): Promise<void> {
  await writeIcons(source, { mac: outFile });
}

export async function genWinIcon(source: IconSource, outFile = WIN_OUTPUT): Promise<void> {
  await writeIcons(source, { win: outFile });
}
