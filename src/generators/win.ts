import type { RenderPng } from '../utils/image.js';

export { WIN_OUTPUT } from '../layout.js';

const sizes = [16, 32, 48, 64, 128, 256];
const HEADER_BYTES = 6;
const ENTRY_BYTES = 16;

export async function createIco(render: RenderPng): Promise<Buffer> {
  const images = await Promise.all(sizes.map(render));
  const dataStart = HEADER_BYTES + ENTRY_BYTES * images.length;
  const file = Buffer.alloc(images.reduce((n, png) => n + png.length, dataStart));
  file.writeUInt16LE(1, 2); // Icon, reserved fields remain zero.
  file.writeUInt16LE(images.length, 4);

  let offset = dataStart;
  for (const [index, png] of images.entries()) {
    const entry = HEADER_BYTES + index * ENTRY_BYTES;
    const dimension = sizes[index] === 256 ? 0 : sizes[index];
    file[entry] = dimension;
    file[entry + 1] = dimension;
    file.writeUInt16LE(1, entry + 4); // Planes
    file.writeUInt16LE(32, entry + 6); // Bits per pixel
    file.writeUInt32LE(png.length, entry + 8);
    file.writeUInt32LE(offset, entry + 12);
    offset += png.copy(file, offset);
  }
  return file;
}
