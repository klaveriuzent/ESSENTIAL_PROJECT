import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

/** Names src/components/index.js exports. */
function exportNames() {
  const src = read('src/components/index.js').replace(/\/\/.*$/gm, '');
  const names = [];
  for (const m of src.matchAll(/export\s*\{([^}]*)\}/g)) {
    for (const part of m[1].split(',')) {
      const name = part.trim().split(/\s+as\s+/).pop().trim();
      if (name) names.push(name);
    }
  }
  return names;
}

describe('type declarations', () => {
  const dts = read('types/index.d.ts');
  const declared = new Set([...dts.matchAll(/export declare (?:const|function) (\w+)/g)].map((m) => m[1]));

  it('declare every export of src/components/index.js (run node scripts/gen-types.mjs after adding one)', () => {
    const missing = exportNames().filter((n) => !declared.has(n));
    assert.deepEqual(missing, [], `no declaration for: ${missing.join(', ')}`);
  });

  it('declare the locale packs and the ConfigProvider types', () => {
    for (const n of ['idID', 'enUS', 'ConfigProvider', 'useConfig', 'useComponentLocale', 'themeVars']) assert.ok(declared.has(n), n);
    for (const t of ['interface Locale', 'interface ConfigProviderProps', 'interface ThemeConfig', 'interface BaseProps']) assert.ok(dts.includes(t), t);
  });

  it('package.json points to them', () => {
    const pkg = JSON.parse(read('package.json'));
    assert.equal(pkg.types, './types/index.d.ts');
    assert.ok(pkg.files.includes('types'));
  });
});
