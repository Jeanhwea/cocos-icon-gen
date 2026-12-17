#!/usr/bin/env node
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { generateIcons } from './generators/index.js';
import { APP_DESCRIPTION, APP_NAME, APP_VERSION } from './version.js';
import { IOS_OUTPUT } from './generators/ios.js';
import { MAC_OUTPUT } from './generators/mac.js';
import { WIN_OUTPUT } from './generators/win.js';

function printUsage(): void {
  console.error(`Usage: ${APP_NAME} <source-image> [output-dir]
${APP_DESCRIPTION}

Options:
  -h, --help       Show this help message
  -v, --version    Show version number
  -i, --ios        Generate iOS icons only (default: all)
  -m, --mac        Generate macOS icon only (default: all)
  -w, --win        Generate Windows icon only (default: all)

When no platform flags are specified, all three icon sets are generated.

Examples:
  ${APP_NAME} icon.png
  ${APP_NAME} icon.png ./output
  ${APP_NAME} --ios icon.png
  ${APP_NAME} --mac --win icon.png

Version: v${APP_VERSION}`);
}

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
    printUsage();
    return;
  }

  if (values.version) {
    console.log(`v${APP_VERSION}`);
    return;
  }

  if (positionals.length < 1) {
    printUsage();
    process.exitCode = 1;
    return;
  }

  const [source, outDir = '.'] = positionals;
  const all = !values.ios && !values.mac && !values.win;
  console.log(`Current Version: v${APP_VERSION}`);
  await generateIcons(source, {
    ios: all || values.ios ? join(outDir, IOS_OUTPUT) : undefined,
    mac: all || values.mac ? join(outDir, MAC_OUTPUT) : undefined,
    win: all || values.win ? join(outDir, WIN_OUTPUT) : undefined,
  });
  console.log('Icons generated successfully!');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
