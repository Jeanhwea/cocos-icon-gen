import {
  ANDROID_OUTPUT,
  IOS_OUTPUT,
  MAC_OUTPUT,
  WIN_OUTPUT,
  resolveOutputs,
  type IconOutputs,
} from '../layout.js';
import type { GeneratedIcons, GenerateIconsOptions, IconSource } from '../types.js';
import { readSource, renderIcons } from '../utils/image.js';
import { overwrite, scanIcons } from './existing.js';
import { createIcns, validateMacSource } from './mac.js';
import { createIco } from './win.js';

const desktopFormats = [
  ['mac', createIcns],
  ['win', createIco],
] as const;

async function generate(input: IconSource, targets: IconOutputs): Promise<GeneratedIcons> {
  const existing = scanIcons(targets);
  const source = await readSource(input);
  if (existing.mac) await validateMacSource(source);

  const files: GeneratedIcons = {};
  const cover = renderIcons(source, 'cover');
  const fill = renderIcons(source, 'fill');
  for (const platform of ['ios', 'android'] as const) {
    const render = platform === 'ios' ? fill : cover;
    for (const { path, size } of existing[platform]) {
      const data = await render(size);
      if (await overwrite(path, data)) (files[platform] ??= []).push(path);
    }
  }

  // Android and both desktop formats share the center-cropped PNG cache.
  for (const [platform, encode] of desktopFormats) {
    const path = existing[platform];
    if (!path) continue;
    const data = await encode(cover);
    if (await overwrite(path, data)) files[platform] = path;
  }
  return files;
}

/** Update existing icons and return their absolute paths in the Cocos project. */
export async function generateIcons(
  source: IconSource,
  options: GenerateIconsOptions = {},
): Promise<GeneratedIcons> {
  return generate(source, resolveOutputs(options));
}

export async function genAndroidIcons(source: IconSource, outDir = ANDROID_OUTPUT): Promise<void> {
  await generate(source, { android: outDir });
}

export async function genIosIcons(source: IconSource, outDir = IOS_OUTPUT): Promise<void> {
  await generate(source, { ios: outDir });
}

export async function genMacIcon(source: IconSource, outFile = MAC_OUTPUT): Promise<void> {
  await generate(source, { mac: outFile });
}

export async function genWinIcon(source: IconSource, outFile = WIN_OUTPUT): Promise<void> {
  await generate(source, { win: outFile });
}
