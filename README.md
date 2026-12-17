<img src="./logo.png" width="96" height="96" alt="cocos-icon-gen logo" />

# @jeansoft/cocos-icon-gen

[![npm version](https://img.shields.io/npm/v/@jeansoft/cocos-icon-gen.svg)](https://www.npmjs.com/package/@jeansoft/cocos-icon-gen)
[![license](https://img.shields.io/npm/l/@jeansoft/cocos-icon-gen.svg)](https://github.com/Jeanhwea/cocos-icon-gen/blob/master/LICENSE)

Generate iOS, macOS, and Windows icons for a Cocos project from one source image. Use the Node.js library in your build script or run the CLI.

## Node.js library

Install the package in your project.

```bash
pnpm add @jeansoft/cocos-icon-gen
```

Save this example as `icons.mjs` next to a square `logo.png` of at least 1024 × 1024 pixels. Run `node icons.mjs` from the project root.

```js
import { generateIcons } from '@jeansoft/cocos-icon-gen';

const files = await generateIcons('logo.png');
console.log(files.ios, files.mac, files.win);
```

To generate a subset in a different directory, pass options as the second argument. The source can also be a `Buffer` or `Uint8Array` containing encoded image bytes.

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

| Option      | Default                   | Behavior                                                                                   |
| ----------- | ------------------------- | ------------------------------------------------------------------------------------------ |
| `outDir`    | Current working directory | Project root for the output layout below. Existing icon files at those paths are replaced. |
| `platforms` | `['ios', 'mac', 'win']`   | A non-empty list of target platforms. Repeated entries are ignored.                        |

`generateIcons` returns a `Promise<GeneratedIcons>` with absolute paths for selected platforms only. The `ios` field is an array of PNG paths. The `mac` and `win` fields each contain one file path. The library writes no console output and rejects the promise on errors.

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
- `output-dir` — Output directory (default: current directory `.`)
- `-h, --help` — Show help
- `-v, --version` — Show version number
- `-i, --ios` — iOS icons only
- `-m, --mac` — macOS icon only
- `-w, --win` — Windows icon only

Omitting platform flags generates all three.

### Examples

```bash
# All three icon sets
cocos-icon-gen icon.png

# Custom output directory
cocos-icon-gen icon.png ./my-icons

# iOS only
cocos-icon-gen --ios icon.png

# macOS and Windows
cocos-icon-gen --mac --win icon.png
```

## Output layout

Both the library and CLI require an image at least 1024 pixels wide and 1024 pixels tall when macOS is selected. They check this before writing any icons. For a non-square source, iOS stretches the image to a square. macOS and Windows crop it to a square from the center.

| Platform | Path                                                                    |
| -------- | ----------------------------------------------------------------------- |
| iOS      | `proj.ios_mac/ios/Images.xcassets/AppIcon.appiconset/` (20 PNGs)        |
| macOS    | `proj.ios_mac/mac/Icon.icns` (16, 32, 128, 256 and 512 pt at 1× and 2×) |
| Windows  | `proj.win32/res/game.ico` (16, 32, 48, 64, 128 and 256 px)              |

## Custom paths and utilities

The single-platform functions let you choose an exact output directory or file. Each returns `Promise<void>`.

```ts
import {
  genIosIcons, // (sourcePath, outDir?) => Promise<void>
  genMacIcon, // (sourcePath, outFile?) => Promise<void>
  genWinIcon, // (sourcePath, outFile?) => Promise<void>
  IOS_ICONS, // IconInfo[] — 20 icon definitions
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
