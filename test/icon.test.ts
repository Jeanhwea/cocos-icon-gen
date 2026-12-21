import { expect, it } from 'vitest';
import { IOS_ICONS, IOS_ICON_NAMES, parseIconSize } from '../src/index.js';

// Expected filenames, pixel sizes and order are independent of the generator.
const icons = [
  ['Icon-29.png', 29],
  ['Icon-76@2x.png', 152],
  ['Icon-40@2x.png', 80],
  ['Icon-40@3x.png', 120],
  ['Icon-50@2x.png', 100],
  ['Icon-83.5@2x.png', 167],
  ['Icon-60@3x.png', 180],
  ['Icon-29@2x.png', 58],
  ['Icon-76.png', 76],
  ['Icon-72.png', 72],
  ['Icon-72@2x.png', 144],
  ['Icon-29@3x.png', 87],
  ['Icon-60@2x.png', 120],
  ['Icon-20@3x.png', 60],
  ['Icon-57.png', 57],
  ['Icon-40.png', 40],
  ['Icon-50.png', 50],
  ['Icon-20@2x.png', 40],
  ['Icon-20.png', 20],
  ['Icon-57@2x.png', 114],
  ['Icon-1024.png', 1024],
] as const;

it('exposes all iOS names and pixel sizes in generation order', () => {
  expect(IOS_ICON_NAMES).toEqual(icons.map(([filename]) => filename));
  expect(IOS_ICONS).toEqual(icons.map(([filename, size]) => ({ filename, size })));
});

it.each(icons)('resolves %s to %i pixels', (filename, size) => {
  expect(parseIconSize(filename)).toBe(size);
});

it.each(['foo.png', 'Icon-.png', 'Icon-abc.png'])('rejects %s', (filename) => {
  expect(() => parseIconSize(filename)).toThrow(`Cannot parse icon size from ${filename}`);
});
