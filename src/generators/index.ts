import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { IOS_OUTPUT, MAC_OUTPUT, WIN_OUTPUT, resolveOutputs, type IconOutputs } from '../layout.js';
import type { GeneratedIcons, GenerateIconsOptions, IconSource } from '../types.js';
import { readSource, renderIcons } from '../utils/image.js';
import { writeIosIcons } from './ios.js';
import { createIcns, validateMacSource } from './mac.js';
import { createIco } from './win.js';

const encoders = { mac: createIcns, win: createIco };

async function generate(input: IconSource, targets: IconOutputs): Promise<GeneratedIcons> {
  const source = await readSource(input);
  if (targets.mac !== undefined) await validateMacSource(source);

  const files: GeneratedIcons = {};
  if (targets.ios !== undefined) files.ios = await writeIosIcons(source, targets.ios);

  // Desktop formats share cropped PNGs. Finish encoding before updating either file.
  const render = renderIcons(source, 'cover');
  const icons = await Promise.all(
    (['mac', 'win'] as const).map(async (platform) => {
      const path = targets[platform];
      if (path === undefined) return;
      return { platform, path, data: await encoders[platform](render) };
    }),
  );
  for (const icon of icons) {
    if (!icon) continue;
    await mkdir(dirname(icon.path), { recursive: true });
    await writeFile(icon.path, icon.data);
    files[icon.platform] = icon.path;
  }
  return files;
}

/** Generate the selected icons and return their absolute paths in the Cocos project. */
export async function generateIcons(
  source: IconSource,
  options: GenerateIconsOptions = {},
): Promise<GeneratedIcons> {
  return generate(source, resolveOutputs(options));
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
