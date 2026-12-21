import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { afterAll, beforeAll, expect, it } from 'vitest';
import {
  generateIcons,
  genAndroidIcons,
  ANDROID_ICONS,
  MAC_OUTPUT,
  genIosIcons,
  genMacIcon,
  genWinIcon,
  IOS_ICONS,
  IOS_ICON_NAMES,
  IOS_OUTPUT,
  WIN_OUTPUT,
} from '../src/index.js';
import { seed } from './seed.js';

const source = resolve('test/fixtures/source.png');
let temp: string;

beforeAll(async () => {
  temp = await mkdtemp(join(tmpdir(), 'cocos-icon-gen-'));
});

afterAll(async () => {
  await rm(temp, { recursive: true, force: true });
});

async function expectPng(input: string | Buffer, size: number) {
  const metadata = await sharp(input).metadata();
  expect(metadata).toMatchObject({ format: 'png', width: size, height: size });
}

it('writes every iOS icon at its resolved pixel size', async () => {
  const outDir = join(temp, 'ios');
  await seed(...IOS_ICON_NAMES.map((name) => join(outDir, name)));
  await genIosIcons(source, outDir);
  expect((await readdir(outDir)).sort()).toEqual([...IOS_ICON_NAMES].sort());
  expect((await sharp(join(outDir, 'Icon-1024.png')).metadata()).hasAlpha).toBe(false);
  for (const { filename, size } of IOS_ICONS) {
    await expectPng(join(outDir, filename), size);
  }
});

it('updates all existing Android launcher sizes', async () => {
  const dir = join(temp, 'android');
  const icons = [
    ['mipmap-mdpi/ic_launcher.png', 48],
    ['mipmap-hdpi/ic_launcher.png', 72],
    ['mipmap-xhdpi/ic_launcher.png', 96],
    ['mipmap-xxhdpi/ic_launcher.png', 144],
    ['mipmap-xxxhdpi/ic_launcher.png', 192],
    ['drawable-nodpi/ic_launcher_art.png', 300],
  ] as const;
  expect(ANDROID_ICONS).toEqual(icons.map(([filename, size]) => ({ filename, size })));
  await seed(...icons.map(([name]) => join(dir, name)));
  await genAndroidIcons(source, dir);
  for (const { filename, size } of ANDROID_ICONS) await expectPng(join(dir, filename), size);
});

it('stores the correct 1x and 2x image formats and sizes in each ICNS entry', async () => {
  const outFile = join(temp, 'mac/Icon.icns');
  await seed(outFile);
  await genMacIcon(source, outFile);
  const data = await readFile(outFile);
  expect(data.toString('ascii', 0, 4)).toBe('icns');
  expect(data.readUInt32BE(4)).toBe(data.length);

  const expected = new Map([
    ['ic04', 16],
    ['ic05', 32],
    ['ic07', 128],
    ['ic08', 256],
    ['ic09', 512],
    ['ic11', 32],
    ['ic12', 64],
    ['ic13', 256],
    ['ic14', 512],
    ['ic10', 1024],
  ]);
  let offset = 8;
  while (offset < data.length) {
    const type = data.toString('ascii', offset, offset + 4);
    const length = data.readUInt32BE(offset + 4);
    expect(length).toBeGreaterThan(8);
    expect(offset + length).toBeLessThanOrEqual(data.length);
    const size = expected.get(type);
    if (!size) throw new Error(`Unknown or duplicate ICNS entry: ${type}`);
    const image = data.subarray(offset + 8, offset + length);
    if (type === 'ic04' || type === 'ic05') {
      expect(image.toString('ascii', 0, 4)).toBe('ARGB');
      // The red fixture has opaque alpha and red planes, then zero green and blue.
      let pos = 4;
      for (const value of [255, 255, 0, 0]) {
        for (let pixel = 0; pixel < size * size; pixel += 128) {
          expect(image[pos++]).toBe(127);
          expect(image.subarray(pos, pos + 128)).toEqual(Buffer.alloc(128, value));
          pos += 128;
        }
      }
    } else {
      await expectPng(image, size);
    }
    expected.delete(type);
    offset += length;
  }
  expect(expected.size).toBe(0);
});

it.runIf(process.platform === 'darwin')(
  'round-trips the small ICNS icons through iconutil',
  async () => {
    const input = join(temp, 'rgb.png');
    const output = join(temp, 'rgb.icns');
    const iconset = join(temp, 'rgb.iconset');
    await sharp({
      create: { width: 1024, height: 1024, channels: 3, background: '#2458ac' },
    })
      .png()
      .toFile(input);
    await seed(output);
    await genMacIcon(input, output);
    execFileSync('/usr/bin/iconutil', ['-c', 'iconset', output, '-o', iconset]);
    for (const size of [16, 32]) {
      const file = join(iconset, `icon_${size}x${size}.png`);
      const actual = await sharp(file).ensureAlpha().raw().toBuffer();
      const expected = await sharp(input).resize(size, size).ensureAlpha().raw().toBuffer();
      expect(actual.equals(expected)).toBe(true);
    }
  },
);

it('writes a contiguous ICO directory with the correct sizes and offsets', async () => {
  const outFile = join(temp, 'win/game.ico');
  await seed(outFile);
  await genWinIcon(source, outFile);
  const data = await readFile(outFile);
  const sizes = [16, 32, 48, 64, 128, 256];
  expect(data.readUInt16LE(0)).toBe(0);
  expect(data.readUInt16LE(2)).toBe(1);
  expect(data.readUInt16LE(4)).toBe(sizes.length);

  let offset = 6 + sizes.length * 16;
  for (const [index, size] of sizes.entries()) {
    const entry = 6 + index * 16;
    expect(data[entry] || 256).toBe(size);
    expect(data[entry + 1] || 256).toBe(size);
    expect(data.readUInt16LE(entry + 4)).toBe(1);
    expect(data.readUInt16LE(entry + 6)).toBe(32);
    const length = data.readUInt32LE(entry + 8);
    expect(data.readUInt32LE(entry + 12)).toBe(offset);
    await expectPng(data.subarray(offset, offset + length), size);
    offset += length;
  }
  expect(offset).toBe(data.length);
});

it.each([genAndroidIcons, genIosIcons, genMacIcon, genWinIcon])(
  '%s reports a missing source',
  async (generate) => {
    const missing = join(temp, 'nonexistent.png');
    await expect(generate(missing, join(temp, 'unused'))).rejects.toThrow(
      `Source image not found: ${missing}`,
    );
  },
);

it('checks the macOS minimum size before writing any requested icons', async () => {
  const small = join(temp, 'small.png');
  await sharp(source).resize(1024, 512).png().toFile(small);
  const root = join(temp, 'invalid');
  const ios = join(root, IOS_OUTPUT, 'Icon-40.png');
  const mac = join(root, MAC_OUTPUT);
  await seed(ios, mac);
  await expect(generateIcons(small, { outDir: root })).rejects.toThrow(/at least 1024x1024/);
  expect(await readFile(ios, 'utf8')).toBe('original');
  expect(await readFile(mac, 'utf8')).toBe('original');
  expect(existsSync(join(root, WIN_OUTPUT))).toBe(false);
});

it('stretches iOS icons with alpha and center-crops desktop icons from the same source', async () => {
  // A green square with red bands on the left and right.
  const input = await sharp({
    create: { width: 48, height: 48, channels: 3, background: '#00ff00' },
  })
    .extend({ left: 24, right: 24, top: 0, bottom: 0, background: '#ff0000' })
    .removeAlpha()
    .png()
    .toBuffer();
  const outDir = join(temp, 'landscape');
  await seed(join(outDir, IOS_OUTPUT, 'Icon-40.png'), join(outDir, WIN_OUTPUT));
  await generateIcons(input, { outDir, platforms: ['ios', 'win'] });
  const ios = await sharp(join(outDir, IOS_OUTPUT, 'Icon-40.png'))
    .raw()
    .toBuffer({ resolveWithObject: true });
  expect(ios.info.channels).toBe(4);
  expect([...ios.data.subarray(0, 4)]).toEqual([255, 0, 0, 255]);
  const center = (ios.info.width / 2) * ios.info.channels;
  expect([...ios.data.subarray(center, center + 4)]).toEqual([0, 255, 0, 255]);

  const ico = await readFile(join(outDir, WIN_OUTPUT));
  const entry = 6 + 2 * 16; // 48 x 48
  const start = ico.readUInt32LE(entry + 12);
  const png = ico.subarray(start, start + ico.readUInt32LE(entry + 8));
  const pixels = await sharp(png).raw().toBuffer();
  expect([...pixels.subarray(0, 3)]).toEqual([0, 255, 0]);
  expect([...pixels.subarray(-3)]).toEqual([0, 255, 0]);
});
