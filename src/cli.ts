#!/usr/bin/env node
import { basename } from 'node:path';
import { parseArgs } from 'node:util';
import { APP_DESCRIPTION, APP_VERSION, generateIcons, parseIconSize } from './index.js';
import { PLATFORMS } from './types.js';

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

async function main(): Promise<void> {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
      ios: { type: 'boolean', short: 'i' },
      mac: { type: 'boolean', short: 'm' },
      win: { type: 'boolean', short: 'w' },
    },
  });

  if (values.help) {
    console.log(usage);
    return;
  }

  if (values.version) {
    console.log(`v${APP_VERSION}`);
    return;
  }

  if (positionals.length < 1 || positionals.length > 2) {
    console.error(usage);
    process.exitCode = 1;
    return;
  }

  const [source, outDir] = positionals;
  const selected = PLATFORMS.filter((platform) => values[platform]);
  console.log(`Current Version: v${APP_VERSION}`);
  const files = await generateIcons(source, {
    outDir,
    platforms: selected.length ? selected : undefined,
  });
  for (const path of files.ios ?? []) {
    const name = basename(path);
    const size = parseIconSize(name);
    console.log(`Generated: ${name} (${size}x${size})`);
  }
  if (files.mac) console.log(`Generated: ${files.mac} (multi-resolution ICNS)`);
  if (files.win) console.log(`Generated: ${files.win} (multi-resolution ICO)`);
  console.log('Icons generated successfully!');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
