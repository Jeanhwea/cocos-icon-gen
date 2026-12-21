import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { APP_DESCRIPTION, APP_NAME, APP_VERSION } from '../src/index.js';

it('exports the package identity and CLI description', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  expect(APP_NAME).toBe('@jeansoft/cocos-icon-gen');
  expect(APP_NAME).toBe(pkg.name);
  expect(APP_VERSION).toBe(pkg.version);
  expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  expect(APP_DESCRIPTION).toBe('Update existing app icons in Cocos projects');
});
