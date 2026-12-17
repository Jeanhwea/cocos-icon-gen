import type { RenderPng } from '../utils/image.js';

export const WIN_OUTPUT = 'proj.win32/res/game.ico';

const ICO_SIZES = [16, 32, 48, 64, 128, 256];
const HEADER_SIZE = 6;
const ENTRY_SIZE = 16;

export async function createIco(render: RenderPng): Promise<Buffer> {
  const images = await Promise.all(ICO_SIZES.map(render));
  const header = Buffer.alloc(HEADER_SIZE + images.length * ENTRY_SIZE);
  header.writeUInt16LE(1, 2); // ICO
  header.writeUInt16LE(images.length, 4);

  let offset = header.length;
  for (const [index, png] of images.entries()) {
    const entry = HEADER_SIZE + index * ENTRY_SIZE;
    const size = ICO_SIZES[index] === 256 ? 0 : ICO_SIZES[index];
    header.writeUInt8(size, entry);
    header.writeUInt8(size, entry + 1);
    header.writeUInt16LE(1, entry + 4); // color planes
    header.writeUInt16LE(32, entry + 6); // bits per pixel
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  }
  return Buffer.concat([header, ...images]);
}
