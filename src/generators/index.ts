import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import sharp from 'sharp';
import { PLATFORMS } from '../types.js';
import type { GeneratedIcons, GenerateIconsOptions, IconPlatform, IconSource } from '../types.js';
import { createPngRenderer, readSource } from '../utils/image.js';
import { IOS_OUTPUT, writeIosIcons } from './ios.js';
import { MAC_OUTPUT, createIcns, validateMacSource } from './mac.js';
import { WIN_OUTPUT, createIco } from './win.js';

const layout = { ios: IOS_OUTPUT, mac: MAC_OUTPUT, win: WIN_OUTPUT };
type IconOutputs = Partial<Record<IconPlatform, string>>;

/**
 * Generate icons in the Cocos project layout and return the files written.
 * @example await generateIcons('logo.png', { outDir: './game', platforms: ['ios', 'win'] })
 */
export async function generateIcons(
  source: IconSource,
  options: GenerateIconsOptions = {},
): Promise<GeneratedIcons> {
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError('Expected an options object with outDir and/or platforms');
  }
  const { outDir = '.', platforms = PLATFORMS } = options;
  if (typeof outDir !== 'string' || !outDir) throw new TypeError('Expected a non-empty outDir');
  if (!Array.isArray(platforms) || !platforms.length) {
    throw new TypeError('Expected a non-empty array of platforms');
  }

  const outputs: IconOutputs = {};
  for (const platform of new Set<IconPlatform>(platforms)) {
    if (!PLATFORMS.includes(platform)) {
      throw new RangeError(`Unknown platform: ${platform}. Expected ${PLATFORMS.join(', ')}`);
    }
    outputs[platform] = resolve(outDir, layout[platform]);
  }
  return writeIcons(source, outputs);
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
