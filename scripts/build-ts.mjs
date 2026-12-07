// node scripts/build-ts.mjs <core|wc|vue>  ->  packages/<name>/lib: the package's JavaScript and type
// declarations, compiled from its TypeScript source (npm run build:core / build:wc / build:vue).
// tsc rewrites './x.ts' to './x.js' in the JavaScript (rewriteRelativeImportExtensions) but leaves the
// declarations as written; they get the same rewrite here, so older TypeScript versions read them too.
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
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

rmSync(lib, { recursive: true, force: true });
const tsc = spawnSync(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), '-p', `packages/${name}`], { cwd: root, stdio: 'inherit' });
if (tsc.status !== 0) process.exit(tsc.status ?? 1);

const SPEC = /(\bfrom\s*|\bimport\s*\(\s*)(['"])(\.{1,2}\/[^'"]+)\.ts\2/g;
for (const file of readdirSync(lib, { recursive: true }).map(String)) {
  if (!file.endsWith('.d.ts')) continue;
  const path = join(lib, file);
  const src = readFileSync(path, 'utf8');
  const out = src.replace(SPEC, (_, lead, q, spec) => `${lead}${q}${spec}.js${q}`);
  if (out !== src) writeFileSync(path, out);
}
