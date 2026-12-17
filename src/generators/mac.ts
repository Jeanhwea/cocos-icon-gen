import sharp from 'sharp';
import type { RenderPng } from '../utils/image.js';

export const MAC_OUTPUT = 'proj.ios_mac/mac/Icon.icns';

// ICNS type codes identify a logical size and scale. Values are actual PNG pixels.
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

export async function validateMacSource(source: Buffer): Promise<void> {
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

export async function createIcns(render: RenderPng): Promise<Buffer> {
  const entries = await Promise.all(
    Object.entries(ICNS_SIZES).map(async ([type, size]) => {
      const png = await render(size);
      return [header(type, 8 + png.length), png];
    }),
  );
  const icns = Buffer.concat([header('icns', 0), ...entries.flat()]);
  icns.writeUInt32BE(icns.length, 4);
  return icns;
}
