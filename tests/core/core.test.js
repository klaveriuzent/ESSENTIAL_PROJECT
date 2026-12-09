// The core package (packages/core) must stay framework-free and usable from strict TypeScript.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const coreSrc = join(root, 'packages/core/src');

function filesUnder(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? filesUnder(p) : /\.ts$/.test(f) ? [p] : [];
  });
}

const tsc = (...args) => spawnSync(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), ...args], { cwd: root, encoding: 'utf8' });

describe('core package', () => {
  it('imports nothing outside itself: no framework, no other package', () => {
    const offenders = [];
    for (const file of filesUnder(coreSrc)) {
      const src = readFileSync(file, 'utf8');
      const specs = [
        ...src.matchAll(/^\s*(?:import|export)\b[^'";]*?\bfrom\s*['"]([^'"]+)['"]/gm),
        ...src.matchAll(/^\s*import\s*['"]([^'"]+)['"]/gm),
        ...src.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g),
      ];
      for (const [, spec] of specs) {
        if (!spec.startsWith('.')) offenders.push(`${relative(root, file)}: ${spec}`);
        else if (relative(coreSrc, join(file, '..', spec)).startsWith('..')) offenders.push(`${relative(root, file)}: ${spec} (outside core)`);
      }
    }
    assert.deepEqual(offenders, []);
  });

  it('has no JSX files', () => {
    const all = readdirSync(coreSrc, { recursive: true }).map(String);
    assert.deepEqual(all.filter((f) => /\.(jsx|tsx)$/.test(f)), []);
  });

  it('writes its type declarations and they work from strict TypeScript', { timeout: 120000 }, () => {
    const build = spawnSync(process.execPath, [join(root, 'scripts/build-ts.mjs'), 'core'], { cwd: root, encoding: 'utf8' });
    assert.equal(build.status, 0, build.stdout + build.stderr);
    // the published declarations point at the .js files that ship, not at the .ts source
    const lib = join(root, 'packages/core/lib');
    const tsSpecs = readdirSync(lib, { recursive: true }).map(String)
      .filter((f) => f.endsWith('.d.ts') && /\bfrom\s*['"]\.{1,2}\/[^'"]+\.ts['"]/.test(readFileSync(join(lib, f), 'utf8')));
    assert.deepEqual(tsSpecs, []);
    const strict = tsc('-p', 'tests/types/core');
    assert.equal(strict.status, 0, strict.stdout + strict.stderr);
  });
});
