<img src="./logo.png" width="96" height="96" alt="cocos-icon-gen logo" />

# @jeansoft/cocos-icon-gen

[![npm version](https://img.shields.io/npm/v/@jeansoft/cocos-icon-gen.svg)](https://www.npmjs.com/package/@jeansoft/cocos-icon-gen)
[![license](https://img.shields.io/npm/l/@jeansoft/cocos-icon-gen.svg)](https://github.com/Jeanhwea/cocos-icon-gen/blob/master/LICENSE)

Update existing iOS, Android, macOS, and Windows icons in a Cocos project from one source image.

The CLI and Node.js library scan the paths listed below before writing. They update existing icon resources and skip missing files and directories. For example, if an iOS app icon set contains only `Icon-40.png`, only that PNG is updated. On Android the generator can also update the existing adaptive icon background color. It leaves asset catalogs and launcher XML layouts untouched.

## Node.js library

Install the package in your project.

```bash
pnpm add @jeansoft/cocos-icon-gen
```

Save this example as `icons.mjs` next to a square `logo.png` of at least 1024 × 1024 pixels. Run `node icons.mjs` from the project root.

```js
import { generateIcons } from '@jeansoft/cocos-icon-gen';

const files = await generateIcons('logo.png');
console.log(files.ios, files.android, files.mac, files.win);
```

To update a subset in another project, pass options as the second argument. The source can also be a `Buffer` or `Uint8Array` containing encoded image bytes.

```ts
import { readFile } from 'node:fs/promises';
import generateIcons, { type GenerateIconsOptions } from '@jeansoft/cocos-icon-gen';

const image = await readFile('logo.png');
const options: GenerateIconsOptions = {
  outDir: './game',
  platforms: ['ios', 'win'],
};
const files = await generateIcons(image, options);
console.log(files.win); // Absolute path ending in game/proj.win32/res/game.ico
```

| Option              | Default                            | Behavior                                                                                       |
| ------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------------- |
| `outDir`            | Current working directory          | Project root for the output layout below. Existing icon files at those paths are replaced.     |
| `platforms`         | `['ios', 'android', 'mac', 'win']` | A non-empty list of target platforms. Repeated entries are ignored.                            |
| `androidBackground` | `'auto'`                           | Pick a background automatically, keep the current color with `'keep'`, or specify `'#RRGGBB'`. |

`generateIcons` returns a `Promise<GeneratedIcons>` with absolute paths for files actually updated. Platforms with no updates are omitted. If nothing matches, the result is `{}`. `ios` and `android` are arrays of updated paths. The Android array includes `values/colors.xml` when the background color changes. The `mac` and `win` fields each contain one file path. The library writes no console output and rejects the promise on errors.

Both the default and named exports refer to the same function. The package includes TypeScript declarations for `IconSource`, `IconPlatform`, `GenerateIconsOptions` and `GeneratedIcons`.

## CLI

Use the locally installed command or run it directly with `npx`.

```bash
pnpm exec cocos-icon-gen logo.png ./game
npx @jeansoft/cocos-icon-gen <source-image> [output-dir]
```

For a global installation, run `pnpm add -g @jeansoft/cocos-icon-gen`.

```bash
cocos-icon-gen <source-image> [output-dir] [options]
```

- `<source-image>` — Source image path (PNG, JPEG, WebP, etc.)
- `output-dir` — Existing project root (default: current directory `.`)
- `-h, --help` — Show help
- `-v, --version` — Show version number
- `-a, --android` — Android icons only
- `--android-background` — Set the adaptive icon background to `auto`, `keep`, or a quoted hex color
- `-i, --ios` — iOS icons only
- `-m, --mac` — macOS icon only
- `-w, --win` — Windows icon only

Omitting platform flags scans all four platforms. The CLI reports each updated path and exits successfully if none match.

### Examples

```bash
# Scan all four platforms
cocos-icon-gen icon.png

# Another project
cocos-icon-gen icon.png ./game

# iOS only
cocos-icon-gen --ios icon.png

# macOS and Windows
cocos-icon-gen --mac --win icon.png
```

## Output layout

Both the library and CLI require an image at least 1024 pixels wide and 1024 pixels tall when macOS is selected and `Icon.icns` exists. They check this before writing any icons. For a non-square source, iOS stretches the image to a square. The 1024 px iOS store icon uses a white background for transparency. Android, macOS and Windows crop the source to a square from the center.

| Platform | Path                                                                                                     |
| -------- | -------------------------------------------------------------------------------------------------------- |
| iOS      | `proj.ios_mac/ios/Images.xcassets/AppIcon.appiconset/` (up to 21 PNGs, including `Icon-1024.png`)        |
| Android  | `proj.android/app/res/mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/ic_launcher.png` (48, 72, 96, 144, 192 px) |
| Android  | `proj.android/app/res/drawable-nodpi/ic_launcher_art.png` (300 px)                                       |
| macOS    | `proj.ios_mac/mac/Icon.icns` (16, 32, 128, 256 and 512 pt at 1× and 2×)                                  |
| Windows  | `proj.win32/res/game.ico` (16, 32, 48, 64, 128 and 256 px)                                               |

## Android adaptive icons

The five legacy `ic_launcher.png` sizes use the full square logo. For the 300 px foreground, the generator reads `mipmap-anydpi-v26/ic_launcher.xml` under `proj.android/app/res`.

- When a foreground inset wraps `@drawable/ic_launcher_art`, Android applies the configured inset. The PNG fills its canvas.
- When the foreground directly references `@drawable/ic_launcher_art`, the generator centers a 204 px image on a 300 px transparent canvas. This gives the same 16% margin on each side.
- Other launcher layouts keep the full square PNG. The generator preserves source transparency and never tries to cut a subject out of a flattened image.

For these two supported foreground layouts, the generator updates only the existing `#RRGGBB` value of `ic_launcher_background` in `values/colors.xml` when the launcher references that color and the foreground PNG exists.

Auto mode runs by default. It samples a narrow band around the square logo before padding, giving the corners more weight. If at least 75% of that band is transparent, it uses the visible mark's dominant color and chooses a light or dark version for contrast. It keeps the project color when there is no clear dominant color or when all RGB channels are within 5 of the current value.

```bash
# Choose the background automatically
cocos-icon-gen --android logo.png ./game

# Optional overrides
cocos-icon-gen --android --android-background '#007BFF' logo.png ./game
cocos-icon-gen --android --android-background keep logo.png ./game
```

## Custom paths and utilities

The single-platform functions let you choose an exact output directory or file. They also skip missing files. Each returns `Promise<void>`.

```ts
import {
  genAndroidIcons, // (sourcePath, outDir?) => Promise<void>
  genIosIcons, // (sourcePath, outDir?) => Promise<void>
  genMacIcon, // (sourcePath, outFile?) => Promise<void>
  genWinIcon, // (sourcePath, outFile?) => Promise<void>
  ANDROID_ICONS, // IconInfo[] — 6 launcher icons
  ANDROID_OUTPUT, // 'proj.android/app/res'
  IOS_ICONS, // IconInfo[] — 21 icon definitions
  IOS_ICON_NAMES, // string[]
  IOS_OUTPUT, // 'proj.ios_mac/ios/Images.xcassets/AppIcon.appiconset'
  MAC_OUTPUT, // 'proj.ios_mac/mac/Icon.icns'
  WIN_OUTPUT, // 'proj.win32/res/game.ico'
  parseIconSize, // (filename: string) => number
} from '@jeansoft/cocos-icon-gen';

import type { IconInfo } from '@jeansoft/cocos-icon-gen';
// { filename: string; size: number }
```

```ts
// Default outputs match the Cocos project layout.
await genAndroidIcons('icon.png'); // proj.android/app/res/...
await genIosIcons('icon.png'); // proj.ios_mac/ios/...
await genIosIcons('icon.png', 'output/ios');
await genMacIcon('icon.png'); // proj.ios_mac/mac/Icon.icns
await genMacIcon('icon.png', 'output/mac/Icon.icns');
await genWinIcon('icon.png'); // proj.win32/res/game.ico
await genWinIcon('icon.png', 'output/win/game.ico');
```

## Development

```bash
pnpm install
pnpm build
pnpm typecheck
pnpm test
pnpm test:package
```

`pnpm test:package` builds the tarball, installs it in an isolated project, compiles a TypeScript consumer and compares its output with the CLI. To try that same build in a sibling project, run `pnpm add ../cocos-icon-gen/temp/cocos-icon-gen.tgz` there.

## License

See [LICENSE](./LICENSE).
