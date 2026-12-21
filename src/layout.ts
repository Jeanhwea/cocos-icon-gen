import { resolve } from 'node:path';
import { PLATFORMS, type GenerateIconsOptions, type IconPlatform } from './types.js';

export const ANDROID_OUTPUT = 'proj.android/app/res';
export const IOS_OUTPUT = 'proj.ios_mac/ios/Images.xcassets/AppIcon.appiconset';
export const MAC_OUTPUT = 'proj.ios_mac/mac/Icon.icns';
export const WIN_OUTPUT = 'proj.win32/res/game.ico';

const layout: Record<IconPlatform, string> = {
  android: ANDROID_OUTPUT,
  ios: IOS_OUTPUT,
  mac: MAC_OUTPUT,
  win: WIN_OUTPUT,
};
export type IconOutputs = Partial<Record<IconPlatform, string>>;

function validateOptions(options: GenerateIconsOptions): void {
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError('Expected an options object with outDir and/or platforms');
  }
  // Catch misspelled keys before falling back to the working directory or all platforms.
  for (const key of Object.keys(options)) {
    if (key !== 'outDir' && key !== 'platforms' && key !== 'androidBackground')
      throw new TypeError(`Unknown option: ${key}`);
  }
  const { outDir, platforms, androidBackground } = options;
  if (
    androidBackground !== undefined &&
    (typeof androidBackground !== 'string' ||
      !/^(auto|keep|#[0-9a-fA-F]{6})$/.test(androidBackground))
  ) {
    throw new TypeError('Expected androidBackground to be auto, keep, or #RRGGBB');
  }
  if (outDir !== undefined && (typeof outDir !== 'string' || !outDir)) {
    throw new TypeError('Expected a non-empty outDir');
  }
  if (platforms !== undefined && (!Array.isArray(platforms) || !platforms.length)) {
    throw new TypeError('Expected a non-empty array of platforms');
  }
}

export function resolveOutputs(options: GenerateIconsOptions): IconOutputs {
  validateOptions(options);
  const { outDir = '.', platforms = PLATFORMS } = options;
  const outputs: IconOutputs = {};
  for (const platform of platforms) {
    if (!PLATFORMS.includes(platform)) {
      throw new RangeError(`Unknown platform: ${platform}. Expected ${PLATFORMS.join(', ')}`);
    }
    outputs[platform] = resolve(outDir, layout[platform]);
  }
  return outputs;
}
