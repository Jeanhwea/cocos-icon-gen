import sharp from 'sharp';
import type { RenderPng } from '../utils/image.js';

export const MAC_OUTPUT = 'proj.ios_mac/mac/Icon.icns';

// ICNS type codes identify a logical size and scale. Values are actual pixel sizes.
const ICNS_SIZES = {
  ic04: 16,
  ic11: 32, // 16@2x
  ic05: 32,
  ic12: 64, // 32@2x
  ic07: 128,
  ic13: 256, // 128@2x
  ic08: 256,
  ic14: 512, // 256@2x
  ic09: 512,
  ic10: 1024, // 512@2x
};

export async function validateMacSource(source: Uint8Array): Promise<void> {
  const { width, height } = await sharp(source).metadata();
  if (!width || !height) {
    throw new Error('Failed to read source image dimensions');
  }
  if (width < 1024 || height < 1024) {
    throw new Error('Source image must be at least 1024x1024 pixels for macOS icons');
  }
}

function header(type: string, length: number): Buffer {
  const buffer = Buffer.alloc(8);
  buffer.write(type, 0, 'ascii');
  buffer.writeUInt32BE(length, 4);
  return buffer;
}

// macOS reads ic04 and ic05 as four RLE planes in A, R, G, B order.
// Literal runs keep the encoder simple for these two small (16 and 32 px) images.
async function encodeArgb(png: Buffer): Promise<Buffer> {
  const rgba = await sharp(png).ensureAlpha().raw().toBuffer();
  const pixels = rgba.length / 4;
  const chunks = [Buffer.from('ARGB')];
  for (const channel of [3, 0, 1, 2]) {
    for (let start = 0; start < pixels; start += 128) {
      const count = Math.min(128, pixels - start);
      const run = Buffer.alloc(count + 1);
      run[0] = count - 1;
      for (let i = 0; i < count; i++) {
        run[i + 1] = rgba[(start + i) * 4 + channel];
      }
      chunks.push(run);
    }
  }
  // Without padding, iconutil drops the last blue sample of a final literal run.
  chunks.push(Buffer.alloc(1));
  return Buffer.concat(chunks);
}

export async function createIcns(render: RenderPng): Promise<Buffer> {
  const entries = await Promise.all(
    Object.entries(ICNS_SIZES).map(async ([type, size]) => {
      const png = await render(size);
      const data = type === 'ic04' || type === 'ic05' ? await encodeArgb(png) : png;
      return [header(type, 8 + data.length), data];
    }),
  );
  const icns = Buffer.concat([header('icns', 0), ...entries.flat()]);
  icns.writeUInt32BE(icns.length, 4);
  return icns;
}
