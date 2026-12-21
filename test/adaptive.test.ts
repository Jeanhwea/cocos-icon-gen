import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { ANDROID_OUTPUT, generateIcons } from '../src/index.js';
import { seed } from './seed.js';

const launcher = `<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background android:drawable="@color/ic_launcher_background" />
  <foreground>
    <!-- Keep a little bleed around the mask. -->
    <inset android:drawable="@drawable/ic_launcher_art" android:inset="16%" />
  </foreground>
</adaptive-icon>`;
const colors = `<resources>
  <!-- <color name="ic_launcher_background">#AABBCC</color> -->
  <color name="other">#007BFF</color>
  <color name="ic_launcher_background"> #007BFF </color>
</resources>`;
const logo = (background: string) =>
  sharp({
    create: { width: 300, height: 300, channels: 4, background },
  })
    .png()
    .toBuffer();

let outDir: string, art: string, legacy: string, xml: string, palette: string;

beforeEach(async () => {
  outDir = await mkdtemp(join(tmpdir(), 'cocos-adaptive-'));
  const res = join(outDir, ANDROID_OUTPUT);
  art = join(res, 'drawable-nodpi/ic_launcher_art.png');
  legacy = join(res, 'mipmap-mdpi/ic_launcher.png');
  xml = join(res, 'mipmap-anydpi-v26/ic_launcher.xml');
  palette = join(res, 'values/colors.xml');
  await seed(art, legacy, xml, palette);
  await writeFile(xml, launcher);
  await writeFile(palette, colors);
});

afterEach(async () => {
  await rm(outDir, { recursive: true, force: true });
});

it('samples the edge, leaves existing XML insets alone and replaces only the referenced color', async () => {
  const source = await sharp(await logo('#C00000'))
    .resize(260, 260)
    .extend({ top: 20, bottom: 20, left: 20, right: 20, background: '#102040' })
    .png()
    .toBuffer();
  const files = await generateIcons(source, { outDir });
  expect(files.android).toEqual([legacy, art, palette]);
  expect(await readFile(xml, 'utf8')).toBe(launcher);
  expect(await readFile(palette, 'utf8')).toBe(colors.replace(' #007BFF ', ' #102040 '));
  expect((await sharp(art).raw().toBuffer()).subarray(0, 4)).toEqual(
    Buffer.from([16, 32, 64, 255]),
  );
  expect((await generateIcons(source, { outDir })).android).toEqual([legacy, art]);
});

it('adds the 16% transparent margin exactly once to a direct foreground, never to legacy icons', async () => {
  const direct = launcher.replace(
    /<foreground>[\s\S]*?<\/foreground>/,
    '<foreground android:drawable="@drawable/ic_launcher_art" />',
  );
  await writeFile(xml, direct);
  await generateIcons(await logo('#00ff00'), { outDir, androidBackground: 'keep' });
  const pixels = await sharp(art).raw().toBuffer();
  const alpha = (x: number, y: number) => pixels[(y * 300 + x) * 4 + 3];
  expect([alpha(47, 150), alpha(48, 48), alpha(251, 251), alpha(252, 150)]).toEqual([
    0, 255, 255, 0,
  ]);
  expect((await sharp(legacy).raw().toBuffer())[3]).toBe(255);
  expect(await readFile(palette, 'utf8')).toBe(colors);
  expect(await readFile(xml, 'utf8')).toBe(direct);
});

it.each(['#007DFD', '#00000000'])(
  'keeps the current background for a matching or transparent edge %s',
  async (color) => {
    const files = await generateIcons(await logo(color), { outDir });
    expect(files.android).toEqual([legacy, art]);
    expect(await readFile(palette, 'utf8')).toBe(colors);
  },
);

it('honors an exact override and rejects invalid colors before writing', async () => {
  const input = await logo('#FF0000');
  await expect(generateIcons(input, { outDir, androidBackground: 'blue' })).rejects.toThrow(
    /androidBackground/,
  );
  expect(await readFile(art, 'utf8')).toBe('original');
  await generateIcons(input, { outDir, androidBackground: '#017BFF' });
  expect(await readFile(palette, 'utf8')).toBe(colors.replace(' #007BFF ', ' #017BFF '));
});

it('leaves unrelated foregrounds, unreferenced colors and missing resources alone', async () => {
  const input = await logo('#ff0000');
  for (const file of [
    launcher.replace('ic_launcher_art', 'other'),
    launcher.replace('ic_launcher_background', 'other'),
  ]) {
    await writeFile(xml, file);
    await generateIcons(input, { outDir });
    expect(await readFile(palette, 'utf8')).toBe(colors);
  }
  await writeFile(xml, launcher);
  await rm(art);
  await generateIcons(input, { outDir });
  expect(existsSync(art)).toBe(false);
  expect(await readFile(palette, 'utf8')).toBe(colors);
  await seed(art);
  await rm(palette);
  await generateIcons(input, { outDir });
  expect(existsSync(palette)).toBe(false);
});

it('uses the background behind a thin outline even when the center dominates the image', async () => {
  const source = await sharp(await logo('#FABE03'))
    .resize(260, 260)
    .extend({ top: 20, bottom: 20, left: 20, right: 20, background: '#0875F0' })
    .png()
    .toBuffer();
  const outlined = await sharp(source)
    .extend({ top: 2, bottom: 2, left: 2, right: 2, background: '#101010' })
    .png()
    .toBuffer();
  await generateIcons(outlined, { outDir });
  const xml = await readFile(palette, 'utf8');
  const match = xml.match(/<color name="ic_launcher_background"> #([0-9A-F]{6}) /);
  const [r, g, b] = Buffer.from(match![1], 'hex');
  expect(r).toBeLessThan(20);
  expect(g).toBeGreaterThan(100);
  expect(b).toBeGreaterThan(220);
});

it.each([
  ['#183060', '#D5DAE2'],
  ['#FECB28', '#3D310A'],
])(
  'chooses a contrasting background for a transparent logo with a %s mark',
  async (color, expected) => {
    const mark = await sharp(await logo(color))
      .resize(160, 160)
      .extend({ top: 70, bottom: 70, left: 70, right: 70, background: '#00000000' })
      .png()
      .toBuffer();
    await generateIcons(mark, { outDir });
    expect(await readFile(palette, 'utf8')).toBe(colors.replace(' #007BFF ', ' ' + expected + ' '));
    expect((await sharp(art).raw().toBuffer())[3]).toBe(0);
  },
);

it('keeps the current background for equally strong competing colors', async () => {
  const split = await sharp(await logo('#FA3400'))
    .resize(150, 300, { fit: 'fill' })
    .extend({ right: 150, background: '#0035FA' })
    .png()
    .toBuffer();
  await generateIcons(split, { outDir });
  expect(await readFile(palette, 'utf8')).toBe(colors);
});
