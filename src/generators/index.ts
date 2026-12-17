import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { IOS_OUTPUT, MAC_OUTPUT, WIN_OUTPUT, resolveOutputs, type IconOutputs } from '../layout.js';
import type { GeneratedIcons, GenerateIconsOptions, IconSource } from '../types.js';
import { readSource, renderIcons } from '../utils/image.js';
import { writeIosIcons } from './ios.js';
import { createIcns, validateMacSource } from './mac.js';
import { createIco } from './win.js';

const desktopFormats = [
  ['mac', createIcns],
  ['win', createIco],
] as const;

async function generate(input: IconSource, targets: IconOutputs): Promise<GeneratedIcons> {
  const source = await readSource(input);
  if (targets.mac !== undefined) await validateMacSource(source);

  const files: GeneratedIcons = {};
  if (targets.ios !== undefined) files.ios = await writeIosIcons(source, targets.ios);

  // Keep one cache across both formats and release each container after writing it.
  const render = renderIcons(source, 'cover');
  for (const [platform, encode] of desktopFormats) {
    const path = targets[platform];
    if (path === undefined) continue;
    const data = await encode(render);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, data);
    files[platform] = path;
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
