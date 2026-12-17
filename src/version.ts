import { createRequire } from 'node:module';

const pkg: { name: string; version: string } = createRequire(import.meta.url)('../package.json');

export const APP_NAME = pkg.name;
export const APP_VERSION = pkg.version;
export const APP_DESCRIPTION = 'Generate app icons for Cocos projects';
