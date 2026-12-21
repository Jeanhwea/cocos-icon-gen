import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import type { RenderPng } from '../utils/image.js';
import { detectBackground } from './background.js';
import { isFile } from './existing.js';

interface AdaptiveIcon {
  art: Buffer;
  colors?: { path: string; data: Buffer };
}

function similar(a: string, b: string): boolean {
  const rgb = Buffer.from(a.slice(1), 'hex');
  const other = Buffer.from(b.slice(1), 'hex');
  return rgb.every((value, i) => Math.abs(value - other[i]) <= 5);
}

// Mask comments and CDATA without changing offsets in the original resource.
function visibleXml(xml: string): string {
  return xml.replace(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>/g, (text) =>
    ' '.repeat(text.length),
  );
}

export async function prepareAdaptiveIcon(
  dir: string,
  render: RenderPng,
  size: number,
  background = 'auto',
): Promise<AdaptiveIcon> {
  const art = await render(size);
  const result: AdaptiveIcon = { art };
  const launcher = join(dir, 'mipmap-anydpi-v26/ic_launcher.xml');
  if (!isFile(launcher)) return result;
  const xml = visibleXml(await readFile(launcher, 'utf8'));
  if (!/<adaptive-icon\b/.test(xml)) return result;

  const direct =
    /<foreground\s+android:drawable\s*=\s*["']@drawable\/ic_launcher_art["']\s*\/>/.test(xml);
  const inset =
    /<foreground\s*>\s*<inset\s[^>]*android:drawable\s*=\s*["']@drawable\/ic_launcher_art["'][^>]*\/>\s*<\/foreground>/.test(
      xml,
    );
  if (!direct && !inset) return result;

  // Only bake in the 16% margin when Android isn't applying an inset drawable.
  if (direct) {
    const pad = Math.round(size * 0.16);
    const inner = size - 2 * pad;
    result.art = await sharp(await render(inner))
      .extend({ top: pad, bottom: pad, left: pad, right: pad, background: '#00000000' })
      .png()
      .toBuffer();
  }

  const path = join(dir, 'values/colors.xml');
  if (
    background === 'keep' ||
    !isFile(path) ||
    !/<background\s+android:drawable\s*=\s*["']@color\/ic_launcher_background["']\s*\/>/.test(xml)
  ) {
    return result;
  }

  const colors = await readFile(path, 'utf8');
  const entry =
    /<color\s+name\s*=\s*["']ic_launcher_background["']\s*>\s*(#[\da-fA-F]{6})\s*<\/color>/.exec(
      visibleXml(colors),
    );
  if (!entry) return result;
  const color = background === 'auto' ? await detectBackground(art) : background;
  if (!color || color.toUpperCase() === entry[1].toUpperCase()) return result;
  if (background === 'auto' && similar(color, entry[1])) return result;

  const start = entry.index + entry[0].indexOf(entry[1]);
  const updated = colors.slice(0, start) + color + colors.slice(start + entry[1].length);
  result.colors = { path, data: Buffer.from(updated) };
  return result;
}
