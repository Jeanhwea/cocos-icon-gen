export interface IconInfo {
  filename: string;
  size: number;
}

export const PLATFORMS = ['ios', 'android', 'mac', 'win'] as const;
export type IconPlatform = (typeof PLATFORMS)[number];

/** Filesystem path or encoded image bytes, including a Node.js Buffer. */
export type IconSource = string | Uint8Array;

export interface GenerateIconsOptions {
  /** Root of the Cocos project. Defaults to the working directory. */
  outDir?: string;
  /** Select one or more platforms. Omit to scan all platforms. */
  platforms?: readonly IconPlatform[];
  /** Adaptive launcher background: 'auto' (default), 'keep', or a #RRGGBB color. */
  androidBackground?: string;
}

/** Absolute paths to the files written, omitting platforms with no updates. */
export interface GeneratedIcons {
  ios?: string[];
  android?: string[];
  mac?: string;
  win?: string;
}
