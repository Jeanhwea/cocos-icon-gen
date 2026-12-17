export interface IconInfo {
  filename: string;
  size: number;
}

export const PLATFORMS = ['ios', 'mac', 'win'] as const;
export type IconPlatform = (typeof PLATFORMS)[number];

/** Filesystem path or encoded image bytes, including a Node.js Buffer. */
export type IconSource = string | Uint8Array;

export interface GenerateIconsOptions {
  /** Root of the Cocos project. Defaults to the working directory. */
  outDir?: string;
  /** Select one or more platforms. Omit to generate all three. */
  platforms?: readonly IconPlatform[];
}

/** Absolute paths to the files written, grouped by selected platform. */
export interface GeneratedIcons {
  ios?: string[];
  mac?: string;
  win?: string;
}
