#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { APP_DESCRIPTION, APP_VERSION, generateIcons, type GeneratedIcons } from './index.js';
import { PLATFORMS } from './types.js';

const flags = {
  help: { type: 'boolean', short: 'h' },
  version: { type: 'boolean', short: 'v' },
  'android-background': { type: 'string' },
  android: { type: 'boolean', short: 'a' },
  ios: { type: 'boolean', short: 'i' },
  mac: { type: 'boolean', short: 'm' },
  win: { type: 'boolean', short: 'w' },
} as const;

const usage = `Usage: cocos-icon-gen <source-image> [output-dir] [options]
${APP_DESCRIPTION}

Options:
  -h, --help       Show this help message
  -v, --version    Show version number
  -a, --android    Update Android launcher icons
  --android-background <color>  Adaptive icon background (auto, keep, or '#RRGGBB')
  -i, --ios        Update iOS icons
  -m, --mac        Update a macOS icon (requires at least 1024x1024)
  -w, --win        Update a Windows icon

Scans all platforms by default. Missing files and directories are skipped.

Examples:
  cocos-icon-gen icon.png
  cocos-icon-gen icon.png ./game
  cocos-icon-gen --ios icon.png
  cocos-icon-gen --mac --win icon.png

Version: v${APP_VERSION}`;

function printResults(files: GeneratedIcons): void {
  const paths = Object.values(files).flat();
  for (const path of paths) console.log(`Updated: ${path}`);
  if (!paths.length) console.log('No existing icons found. Nothing updated.');
}

async function main(args: string[]): Promise<void> {
  const { values, positionals } = parseArgs({ args, options: flags, allowPositionals: true });
  if (values.help) return console.log(usage);
  if (values.version) return console.log(`v${APP_VERSION}`);
  if (positionals.length < 1 || positionals.length > 2) {
    process.exitCode = 1;
    return console.error(usage);
  }

  const [source, outDir] = positionals;
  const selected = PLATFORMS.filter((key) => values[key]);
  const platforms = selected.length ? selected : PLATFORMS;
  console.log(`Current Version: v${APP_VERSION}`);
  const androidBackground = values['android-background'];
  printResults(await generateIcons(source, { outDir, platforms, androidBackground }));
}

main(process.argv.slice(2)).catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
