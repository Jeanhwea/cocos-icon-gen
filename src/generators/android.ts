import type { IconInfo } from '../types.js';

export { ANDROID_OUTPUT } from '../layout.js';

export const ANDROID_ART = 'drawable-nodpi/ic_launcher_art.png';
export const ANDROID_ICONS: IconInfo[] = [
  { filename: 'mipmap-mdpi/ic_launcher.png', size: 48 },
  { filename: 'mipmap-hdpi/ic_launcher.png', size: 72 },
  { filename: 'mipmap-xhdpi/ic_launcher.png', size: 96 },
  { filename: 'mipmap-xxhdpi/ic_launcher.png', size: 144 },
  { filename: 'mipmap-xxxhdpi/ic_launcher.png', size: 192 },
  { filename: ANDROID_ART, size: 300 },
];
