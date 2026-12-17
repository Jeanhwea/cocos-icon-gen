#!/usr/bin/env node
import { parseArgs } from 'node:util';
import {
  APP_DESCRIPTION,
  APP_VERSION,
  generateIcons,
  IOS_ICONS,
  type GeneratedIcons,
} from './index.js';
import { PLATFORMS } from './types.js';

const flags = {
  help: { type: 'boolean', short: 'h' },
  version: { type: 'boolean', short: 'v' },
  ios: { type: 'boolean', short: 'i' },
  mac: { type: 'boolean', short: 'm' },
  win: { type: 'boolean', short: 'w' },
} as const;

const usage = `Usage: cocos-icon-gen <source-image> [output-dir] [options]
${APP_DESCRIPTION}

Options:
  -h, --help       Show this help message
  -v, --version    Show version number
  -i, --ios        Generate iOS icons
  -m, --mac        Generate a macOS icon (requires at least 1024x1024)
  -w, --win        Generate a Windows icon

When no platform flags are specified, all three icon sets are generated.

Examples:
  cocos-icon-gen icon.png
  cocos-icon-gen icon.png ./output
  cocos-icon-gen --ios icon.png
  cocos-icon-gen --mac --win icon.png

Version: v${APP_VERSION}`;

function printResults(files: GeneratedIcons): void {
  if (files.ios) {
    for (const { filename, size } of IOS_ICONS) {
      console.log(`Generated: ${filename} (${size}x${size})`);
    }
  }
  if (files.mac) console.log(`Generated: ${files.mac} (multi-resolution ICNS)`);
  if (files.win) console.log(`Generated: ${files.win} (multi-resolution ICO)`);
  console.log('Icons generated successfully!');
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
  printResults(await generateIcons(source, { outDir, platforms }));
}

main(process.argv.slice(2)).catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
