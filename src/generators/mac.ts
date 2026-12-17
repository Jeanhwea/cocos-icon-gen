import sharp from 'sharp';
import type { RenderPng } from '../utils/image.js';

export { MAC_OUTPUT } from '../layout.js';

// Keep the ICNS slot order stable. Two slots can share the same physical size.
const slots = [
  ['ic04', 16],
  ['ic11', 32],
  ['ic05', 32],
  ['ic12', 64],
  ['ic07', 128],
  ['ic13', 256],
  ['ic08', 256],
  ['ic14', 512],
  ['ic09', 512],
  ['ic10', 1024],
] as const;

const HEADER_BYTES = 8;
const LITERAL_SIZE = 128;

export async function validateMacSource(source: Uint8Array): Promise<void> {
  const { width, height } = await sharp(source).metadata();
  if (!width || !height) throw new Error('Failed to read source image dimensions');
  if (Math.min(width, height) < 1024) {
    throw new Error('Source image must be at least 1024x1024 pixels for macOS icons');
  }
}

// The 16px and 32px 1x slots use planar ARGB. Each channel fills whole
// 128-byte literal runs. Keep one zero pad byte for iconutil's last sample.
async function encodeArgb(png: Buffer): Promise<Buffer> {
  const rgba = await sharp(png).ensureAlpha().raw().toBuffer();
  const runs = rgba.length / LITERAL_SIZE;
  const output = Buffer.alloc(4 + runs + rgba.length + 1);
  let offset = output.write('ARGB');
  for (const channel of [3, 0, 1, 2]) {
    for (let start = channel; start < rgba.length; start += 4 * LITERAL_SIZE) {
      output[offset++] = LITERAL_SIZE - 1;
      for (let i = 0; i < LITERAL_SIZE; i++) output[offset++] = rgba[start + i * 4];
    }
  }
  return output;
}

export async function createIcns(render: RenderPng): Promise<Buffer> {
  const entries = await Promise.all(
    slots.map(async ([type, size]) => {
      const png = await render(size);
      const data = type === 'ic04' || type === 'ic05' ? await encodeArgb(png) : png;
      return { type, data };
    }),
  );

  // Both the container and its entries include the header in their length.
  const length = entries.reduce((n, entry) => n + HEADER_BYTES + entry.data.length, HEADER_BYTES);
  const file = Buffer.alloc(length);
  file.write('icns');
  let offset = file.writeUInt32BE(length, 4);
  for (const { type, data } of entries) {
    file.write(type, offset);
    offset = file.writeUInt32BE(HEADER_BYTES + data.length, offset + 4);
    offset += data.copy(file, offset);
  }
  return file;
}
