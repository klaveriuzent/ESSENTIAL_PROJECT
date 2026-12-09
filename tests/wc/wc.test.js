// The Web Components package (packages/wc) depends on the core package only, registers every element
// it defines, and its types work from strict TypeScript.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { withSourceFlags } from '../../scripts/node-flags.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const wcSrc = join(root, 'packages/wc/src');
const files = readdirSync(wcSrc).filter((f) => f.endsWith('.ts'));
const read = (f) => readFileSync(join(wcSrc, f), 'utf8');
const run = (...args) => spawnSync(process.execPath, withSourceFlags(...args), { cwd: root, encoding: 'utf8' });

describe('web components package', () => {
  it('imports only the core package and its own modules', () => {
    const offenders = [];
    for (const f of files) {
      const src = read(f);
      const specs = [...src.matchAll(/^\s*(?:import|export)\b[^'";]*?\bfrom\s*['"]([^'"]+)['"]/gm), ...src.matchAll(/^\s*import\s*['"]([^'"]+)['"]/gm)];
      for (const [, spec] of specs) {
        if (spec.startsWith('./')) continue;
        if (spec.startsWith('@klaveriuzent/essential-ui-core/')) continue;
        offenders.push(`${f}: ${spec}`);
      }
    }
    assert.deepEqual(offenders, []);
  });

  it('never builds markup from strings or writes style attributes (strict CSP, no injection)', () => {
    const bad = [];
    for (const f of files) {
      const src = read(f).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
      if (/\.innerHTML\s*=|\.outerHTML\s*=|insertAdjacentHTML|document\.write|\beval\(|new Function\(|setAttribute\(\s*['"]style['"]/.test(src)) bad.push(f);
    }
    assert.deepEqual(bad, []);
  });

  it('every element module is exported from index.ts', () => {
    const index = read('index.ts');
    const defining = files.filter((f) => /^\w+\.define\('eui-[a-z0-9-]+'\);/m.test(read(f)));
    const missing = defining.filter((f) => !index.includes(`'./${f}'`));
    assert.deepEqual(missing, []);
  });

  it('its type declarations work from strict TypeScript', { timeout: 180000 }, () => {
    const tsc = join(root, 'node_modules/typescript/bin/tsc');
    for (const step of [[join(root, 'scripts/build-ts.mjs'), 'core'], [join(root, 'scripts/build-ts.mjs'), 'wc'], [join(root, 'packages/wc/scripts/element-types.mjs')], [tsc, '-p', 'tests/types/wc']]) {
      const r = run(...step);
      assert.equal(r.status, 0, `${relative(root, step.at(-1))}: ${r.stdout}${r.stderr}`);
    }
  });
});
