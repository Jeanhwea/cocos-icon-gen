import type { IconInfo } from '../types.js';

export { IOS_OUTPUT } from '../layout.js';

// Order is observable both in the returned paths and in CLI output.
const variants = [
  '29',
  '76@2x',
  '40@2x',
  '40@3x',
  '50@2x',
  '83.5@2x',
  '60@3x',
  '29@2x',
  '76',
  '72',
  '72@2x',
  '29@3x',
  '60@2x',
  '20@3x',
  '57',
  '40',
  '50',
  '20@2x',
  '20',
  '57@2x',
  '1024',
];

export const IOS_ICON_NAMES = variants.map((variant) => `Icon-${variant}.png`);

/** Convert a point size and scale to pixels, e.g. Icon-83.5@2x.png gives 167. */
export function parseIconSize(filename: string): number {
  const match = /Icon-([\d.]+)(?:@(\d)x)?\.png$/.exec(filename);
  if (!match) throw new Error(`Cannot parse icon size from ${filename}`);
  const [, points, scale = '1'] = match;
  return Math.round(Number.parseFloat(points) * Number(scale));
}

export const IOS_ICONS: IconInfo[] = IOS_ICON_NAMES.map((filename) => ({
  filename,
  size: parseIconSize(filename),
}));
