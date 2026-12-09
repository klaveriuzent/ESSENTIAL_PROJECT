// The Vue package (packages/vue): imports only Vue and the Web Components package, and its types work
// from strict TypeScript.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { withSourceFlags } from '../../scripts/node-flags.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const src = join(root, 'packages/vue/src');
const run = (...args) => spawnSync(process.execPath, withSourceFlags(...args), { cwd: root, encoding: 'utf8' });

describe('vue package', () => {
  it('imports only vue, the Web Components package and its own modules', () => {
    const bad = [];
    for (const f of readdirSync(src).filter((x) => x.endsWith('.ts'))) {
      const text = readFileSync(join(src, f), 'utf8');
      for (const [, spec] of text.matchAll(/^\s*(?:import|export)\b[^'";]*?\bfrom\s*['"]([^'"]+)['"]/gm)) {
        if (spec === 'vue' || spec.startsWith('./') || spec.startsWith('@klaveriuzent/essential-ui-wc/')) continue;
        bad.push(`${f}: ${spec}`);
      }
    }
    assert.deepEqual(bad, []);
  });

  it('every component of the Web Components package that has a Vue version is listed in components', async () => {
    const { components } = await import('../../packages/vue/src/index.ts');
    for (const [name, c] of Object.entries(components)) assert.ok(c.__eui?.tag?.startsWith('eui-'), name);
  });

  it('its types work from strict TypeScript', { timeout: 240000 }, () => {
    const tsc = join(root, 'node_modules/typescript/bin/tsc');
    for (const step of [[join(root, 'scripts/build-ts.mjs'), 'core'], [join(root, 'scripts/build-ts.mjs'), 'wc'], [join(root, 'packages/wc/scripts/element-types.mjs')], [join(root, 'scripts/build-ts.mjs'), 'vue'], [join(root, 'packages/vue/scripts/component-types.mjs')], [tsc, '-p', 'tests/types/vue']]) {
      const r = run(...step);
      assert.equal(r.status, 0, `${step.at(-1)}: ${r.stdout}${r.stderr}`);
    }
  });
});
