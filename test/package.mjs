import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// Install outside the repo so the consumer cannot pick up our dev dependencies.
const cwd = await mkdtemp(join(tmpdir(), 'cocos-icon-consumer-'));
const run = (...args) => execFileSync(process.execPath, args, { cwd, stdio: 'inherit' });
const pnpm = (...args) => run(process.env.npm_execpath, ...args);

try {
  const dependencies = { '@jeansoft/cocos-icon-gen': 'file:./cocos-icon-gen.tgz' };
  await writeFile(join(cwd, 'package.json'), JSON.stringify({ private: true, dependencies }));
  await copyFile('temp/cocos-icon-gen.tgz', join(cwd, 'cocos-icon-gen.tgz'));
  await copyFile('test/fixtures/consumer.mts', join(cwd, 'consumer.mts'));
  await copyFile('test/fixtures/source.png', join(cwd, 'logo.png'));
  pnpm('install', '--ignore-scripts', '--prefer-offline');
  run(
    resolve('node_modules/typescript/bin/tsc'),
    '--strict',
    '--module',
    'NodeNext',
    'consumer.mts',
  );
  const win = 'proj.win32/res/game.ico';
  for (const file of [
    win,
    join('desktop', win),
    join('cli', win),
    'proj.ios_mac/mac/Icon.icns',
    'proj.ios_mac/ios/Images.xcassets/AppIcon.appiconset/Icon-1024.png',
    'proj.android/app/res/mipmap-mdpi/ic_launcher.png',
  ]) {
    await mkdir(join(cwd, dirname(file)), { recursive: true });
    await writeFile(join(cwd, file), '');
  }
  run('consumer.mjs');
  pnpm('exec', 'cocos-icon-gen', '--win', 'logo.png', 'cli');

  const expected = await readFile(join(cwd, win));
  assert.equal(expected.readUInt16LE(4), 6);
  for (const dir of ['desktop', 'cli']) {
    assert.deepEqual(await readFile(join(cwd, dir, win)), expected);
  }
} finally {
  await rm(cwd, { recursive: true, force: true });
}
