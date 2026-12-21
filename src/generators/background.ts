import sharp from 'sharp';

const SIZE = 128;
const BAND = 4;

function dominantColor(pixels: Buffer, border: boolean) {
  const groups = new Map<string, { weight: number; sum: number[] }>();
  let total = 0;
  let transparent = 0;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const dx = Math.min(x, SIZE - 1 - x);
      const dy = Math.min(y, SIZE - 1 - y);
      if (border && Math.min(dx, dy) >= BAND) continue;

      // Corners often show the background even when the subject reaches one side.
      const weight = border && Math.max(dx, dy) < 3 * BAND ? 2 : 1;
      const offset = (y * SIZE + x) * 4;
      const alpha = pixels[offset + 3];
      if (alpha < 32) transparent += weight;
      if (border || alpha >= 240) total += weight;
      if (alpha < 240) continue;

      const rgb = Array.from(pixels.subarray(offset, offset + 3));
      const key = rgb.map((v) => Math.round(v / 32)).join(',');
      const group = groups.get(key) ?? { weight: 0, sum: [0, 0, 0] };
      group.weight += weight;
      rgb.forEach((v, i) => (group.sum[i] += v * weight));
      groups.set(key, group);
    }
  }
  const [top, second] = [...groups.values()].sort((a, b) => b.weight - a.weight);
  const confident = top && top.weight >= total * 0.1 && top.weight > (second?.weight ?? 0) * 1.1;
  return {
    transparentBorder: border && transparent >= total * 0.75,
    rgb: confident ? top.sum.map((value) => Math.round(value / top.weight)) : undefined,
  };
}

// For a standalone mark, compare a tint and a shade of its own color.
function contrastingBackground(rgb: number[]): number[] {
  const light = rgb.map((v) => Math.round(0.18 * v + 0.82 * 255));
  const dark = rgb.map((v) => Math.round(0.24 * v));
  const luminance = (color: number[]) => {
    const [r, g, b] = color.map((v) => (v / 255) ** 2.2);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
  };
  const subject = luminance(rgb);
  return luminance(light) / subject > subject / luminance(dark) ? light : dark;
}

export async function detectBackground(art: Buffer): Promise<string | undefined> {
  const pixels = await sharp(art).resize(SIZE, SIZE).ensureAlpha().raw().toBuffer();
  const edge = dominantColor(pixels, true);
  let rgb = edge.rgb;
  if (edge.transparentBorder) {
    const subject = dominantColor(pixels, false).rgb;
    if (!subject) return;
    rgb = contrastingBackground(subject);
  }
  if (rgb) return '#' + Buffer.from(rgb).toString('hex').toUpperCase();
}
