import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import generate, {
  generateIcons,
  IOS_ICON_NAMES,
  IOS_OUTPUT,
  MAC_OUTPUT,
  WIN_OUTPUT,
  type GenerateIconsOptions,
} from '../src/index.js';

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
  const files = await generateIcons(source, { outDir });
  expect(files).toEqual({
    ios: IOS_ICON_NAMES.map((name) => join(outDir, IOS_OUTPUT, name)),
    mac: join(outDir, MAC_OUTPUT),
    win: join(outDir, WIN_OUTPUT),
  });
  for (const path of Object.values(files).flat()) expect(existsSync(path)).toBe(true);
  expect(log).not.toHaveBeenCalled();
});

it('accepts image bytes and generates only the requested platforms', async () => {
  const input = await readFile(source);
  const options = { outDir: temp, platforms: ['win', 'ios', 'win'] } as const;
  expect(generate).toBe(generateIcons);
  const files = await generate(input, options);
  expect(files.ios).toHaveLength(20);
  expect(files.win).toBe(join(temp, WIN_OUTPUT));
  expect(files).not.toHaveProperty('mac');
  expect(existsSync(join(temp, MAC_OUTPUT))).toBe(false);
});

it('can generate Windows icons from a small Uint8Array without macOS validation', async () => {
  const input = await readFile(join('test/output-cli', IOS_OUTPUT, 'Icon-20.png'));
  const files = await generateIcons(new Uint8Array(input), { outDir: temp, platforms: ['win'] });
  expect(files).toEqual({ win: join(temp, WIN_OUTPUT) });
  expect(existsSync(join(temp, IOS_OUTPUT))).toBe(false);
  expect((await readFile(join(temp, WIN_OUTPUT))).readUInt16LE(4)).toBe(6);
});

it.each([
  { platforms: [], error: /non-empty array/ },
  { platforms: ['ios', 'android'], error: /Unknown platform: android/ },
  { platforms: 'win', error: /non-empty array/ },
])('rejects invalid platform selection $platforms before writing', async ({ platforms, error }) => {
  const outDir = join(temp, 'invalid');
  const options = { outDir, platforms } as GenerateIconsOptions;
  await expect(generateIcons(source, options)).rejects.toThrow(error);
  expect(existsSync(outDir)).toBe(false);
});

it('rejects invalid image data without creating output files', async () => {
  const outDir = join(temp, 'invalid');
  await expect(generateIcons(Buffer.from('not an image'), { outDir })).rejects.toThrow();
  expect(existsSync(outDir)).toBe(false);
});

it('rejects misspelled options instead of writing to the default layout', async () => {
  const options = { outDir: join(temp, 'invalid'), platform: 'win' };
  await expect(generateIcons(source, options)).rejects.toThrow('Unknown option: platform');
  expect(existsSync(options.outDir)).toBe(false);
});

it('rejects an empty output directory', async () => {
  await expect(generateIcons(source, { outDir: '' })).rejects.toThrow(/non-empty outDir/);
});
