// node scripts/build-ts.mjs <core|wc|vue> [--force]  ->  packages/<name>/lib: the package's JavaScript and type
// declarations, compiled from its TypeScript source (npm run build in packages/core, wc and vue; at the root
// npm run build:core / build:wc / build:vue). Shared by those three packages and run by the tests, so it
// stays in the root scripts/ folder.
// tsc rewrites './x.ts' to './x.js' in the JavaScript (rewriteRelativeImportExtensions) but leaves the
// declarations as written; they get the same rewrite here (side-effect imports `import './x.ts'` too), so
// older TypeScript versions read them too.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PACKAGES = ['core', 'wc', 'vue'];
const name = process.argv[2];
if (!PACKAGES.includes(name)) {
  console.error(`usage: node scripts/build-ts.mjs <${PACKAGES.join('|')}>`);
  process.exit(2);
}

const root = fileURLToPath(new URL('..', import.meta.url));
const lib = join(root, 'packages', name, 'lib');

// One build of a package at a time: tests build the core from several files at once, and two builds
// clearing and writing the same lib/ break each other. The lock is a directory (mkdir is atomic); a lock
// older than two minutes is left over from a build that was killed.
const lock = join(root, 'node_modules', '.cache', `build-ts-${name}.lock`);
mkdirSync(join(root, 'node_modules', '.cache'), { recursive: true });
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
for (;;) {
  try {
    mkdirSync(lock);
    break;
  } catch (err) {
    if (err.code !== 'EEXIST') throw err;
    try {
      if (Date.now() - statSync(lock).mtimeMs > 120_000) rmSync(lock, { recursive: true, force: true });
    } catch {
      // the other build just released it
    }
    sleep(200);
  }
}
process.on('exit', () => rmSync(lock, { recursive: true, force: true }));

// lib/ that is newer than every input is kept: a test reading it is not disturbed by another test's build.
// --force always rebuilds.
const stamp = join(lib, '.build-stamp');
const pkgDir = join(root, 'packages', name);
const inputs = [
  ...readdirSync(join(pkgDir, 'src'), { recursive: true }).map((f) => join(pkgDir, 'src', String(f))),
  join(pkgDir, 'tsconfig.json'),
  join(pkgDir, 'package.json'),
  fileURLToPath(import.meta.url),
];
const newest = Math.max(...inputs.map((p) => statSync(p).mtimeMs));
const stampTime = (() => {
  try {
    return statSync(stamp).mtimeMs;
  } catch {
    return -1;
  }
})();
if (!process.argv.includes('--force') && stampTime >= newest) process.exit(0);

rmSync(lib, { recursive: true, force: true });
const tsc = spawnSync(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), '-p', `packages/${name}`], { cwd: root, stdio: 'inherit' });
if (tsc.status !== 0) process.exit(tsc.status ?? 1);

const SPEC = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)(['"])(\.{1,2}\/[^'"]+)\.ts\2/g;
for (const file of readdirSync(lib, { recursive: true }).map(String)) {
  if (!file.endsWith('.d.ts')) continue;
  const path = join(lib, file);
  const src = readFileSync(path, 'utf8');
  const out = src.replace(SPEC, (_, lead, q, spec) => `${lead}${q}${spec}.js${q}`);
  if (out !== src) writeFileSync(path, out);
}
writeFileSync(stamp, `${new Date().toISOString()}
`);
