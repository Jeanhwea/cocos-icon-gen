import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import generate, {
  generateIcons,
  ANDROID_OUTPUT,
  IOS_ICON_NAMES,
  IOS_OUTPUT,
  MAC_OUTPUT,
  WIN_OUTPUT,
  type GenerateIconsOptions,
} from '../src/index.js';
import { seed } from './seed.js';

const source = resolve('test/fixtures/source.png');
let temp: string;

beforeEach(async () => {
  temp = await mkdtemp(join(tmpdir(), 'cocos-api-'));
});

afterEach(async () => {
  vi.restoreAllMocks();
  await rm(temp, { recursive: true, force: true });
});

it('generates all platforms by default and returns absolute output paths without logging', async () => {
  const log = vi.spyOn(console, 'log');
  const outDir = join(temp, 'my game');
  const expected = {
    android: [join(outDir, ANDROID_OUTPUT, 'drawable-nodpi/ic_launcher_art.png')],
    ios: IOS_ICON_NAMES.map((name) => join(outDir, IOS_OUTPUT, name)),
    mac: join(outDir, MAC_OUTPUT),
    win: join(outDir, WIN_OUTPUT),
  };
  await seed(...Object.values(expected).flat());
  const files = await generateIcons(source, { outDir });
  expect(files).toEqual(expected);
  for (const path of Object.values(files).flat())
    expect((await readFile(path)).length).toBeGreaterThan(8);
  expect(log).not.toHaveBeenCalled();
});

it('accepts image bytes and generates only the requested platforms', async () => {
  const input = await readFile(source);
  const options = { outDir: temp, platforms: ['win', 'ios', 'win'] } as const;
  expect(generate).toBe(generateIcons);
  const ios = join(temp, IOS_OUTPUT, 'Icon-1024.png');
  const android = join(temp, ANDROID_OUTPUT, 'mipmap-mdpi/ic_launcher.png');
  await seed(ios, android, join(temp, WIN_OUTPUT));
  const files = await generate(input, options);
  expect(files.ios).toEqual([ios]);
  expect(files.android).toBeUndefined();
  expect(await readFile(android, 'utf8')).toBe('original');
  expect(files.win).toBe(join(temp, WIN_OUTPUT));
  expect(files).not.toHaveProperty('mac');
  expect(existsSync(join(temp, MAC_OUTPUT))).toBe(false);
});

it('can generate Windows icons from a small Uint8Array without macOS validation', async () => {
  const input = await readFile(join('test/output-cli', IOS_OUTPUT, 'Icon-20.png'));
  await seed(join(temp, WIN_OUTPUT));
  const files = await generateIcons(new Uint8Array(input), { outDir: temp });
  expect(files).toEqual({ win: join(temp, WIN_OUTPUT) });
  expect(existsSync(join(temp, IOS_OUTPUT))).toBe(false);
  expect((await readFile(join(temp, WIN_OUTPUT))).readUInt16LE(4)).toBe(6);
});

it.each([
  { platforms: [], error: /non-empty array/ },
  { platforms: ['ios', 'linux'], error: /Unknown platform: linux/ },
  { platforms: 'win', error: /non-empty array/ },
])('rejects invalid platform selection $platforms before writing', async ({ platforms, error }) => {
  const outDir = join(temp, 'invalid');
  const options = { outDir, platforms } as GenerateIconsOptions;
  await expect(generateIcons(source, options)).rejects.toThrow(error);
  expect(existsSync(outDir)).toBe(false);
});

it('rejects invalid image data without creating output files', async () => {
  const outDir = join(temp, 'invalid');
  const icon = join(outDir, WIN_OUTPUT);
  await seed(icon);
  await expect(generateIcons(Buffer.from('not an image'), { outDir })).rejects.toThrow();
  expect(await readFile(icon, 'utf8')).toBe('original');
});

it('rejects misspelled options instead of writing to the default layout', async () => {
  const options = { outDir: join(temp, 'invalid'), platform: 'win' };
  await expect(generateIcons(source, options)).rejects.toThrow('Unknown option: platform');
  expect(existsSync(options.outDir)).toBe(false);
});

it('rejects an empty output directory', async () => {
  await expect(generateIcons(source, { outDir: '' })).rejects.toThrow(/non-empty outDir/);
});

it('skips a missing project without creating a directory', async () => {
  const outDir = join(temp, 'absent');
  expect(await generateIcons(source, { outDir })).toEqual({});
  expect(existsSync(outDir)).toBe(false);
});

it('updates individual PNGs while leaving absent icons and unrelated files alone', async () => {
  const ios = join(temp, IOS_OUTPUT, 'Icon-40.png');
  const android = join(temp, ANDROID_OUTPUT, 'mipmap-hdpi/ic_launcher.png');
  const contents = join(temp, IOS_OUTPUT, 'Contents.json');
  const xml = join(temp, ANDROID_OUTPUT, 'mipmap-anydpi-v26/ic_launcher.xml');
  const unrelated = join(temp, IOS_OUTPUT, 'other.png');
  await seed(ios, android, contents, xml, unrelated);

  expect(await generateIcons(source, { outDir: temp })).toEqual({ ios: [ios], android: [android] });
  for (const path of [contents, xml, unrelated])
    expect(await readFile(path, 'utf8')).toBe('original');
  expect(existsSync(join(temp, IOS_OUTPUT, 'Icon-1024.png'))).toBe(false);
  expect(existsSync(join(temp, ANDROID_OUTPUT, 'mipmap-xxxhdpi'))).toBe(false);
  expect(existsSync(join(temp, MAC_OUTPUT))).toBe(false);
  expect(existsSync(join(temp, WIN_OUTPUT))).toBe(false);
});
