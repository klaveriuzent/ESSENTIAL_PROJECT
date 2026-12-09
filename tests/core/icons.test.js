import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as shapeData from '@klaveriuzent/essential-ui-core/icons.js';

const root = fileURLToPath(new URL('../..', import.meta.url));
const source = readFileSync(join(root, 'packages/react/src/lib/icons.tsx'), 'utf8');

// node cannot import .tsx: read icons.tsx as text; the shapes themselves come from the core package
const defs = [...source.matchAll(/^export const (\w+) = \/\* @__PURE__ \*\/ icon\('(\w+)', shapes\.(\w+)\);\r?$/gm)].map(([, name, display, key]) => ({
  name,
  display,
  key,
  shapes: shapeData[key],
}));
const aliases = [...source.matchAll(/^ {2}(\w+) as (\w+),\r?$/gm)].map(([, from, to]) => ({ from, to }));

function filesUnder(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? filesUnder(join(dir, e.name)) : /\.(jsx?|mjs|tsx?)$/.test(e.name) ? [join(dir, e.name)] : []
  );
}

describe('built-in icons', () => {
  it('every icon is marked pure, so bundlers drop the icons an app does not use', () => {
    const unmarked = source.split(/\r?\n/).filter((l) => /^export const \w+ = icon\(/.test(l));
    assert.deepEqual(unmarked, [], 'add the @__PURE__ annotation before icon(');
  });

  it('defines a good number of icons, each once and in alphabetical order', () => {
    assert.ok(defs.length >= 200, `only ${defs.length} icons`);
    const names = defs.map((d) => d.name);
    assert.equal(new Set(names).size, names.length);
    assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, 'en')));
  });

  it('gives each icon its own name as display name and its own shapes', () => {
    for (const d of defs) {
      assert.equal(d.display, d.name);
      assert.equal(d.key, d.name);
    }
  });

  it('the core package holds the shapes of exactly these icons', () => {
    assert.deepEqual(Object.keys(shapeData).sort(), defs.map((d) => d.name).sort());
  });

  it('exports every icon with an Icon suffix, and nothing else besides createIcon', () => {
    const byName = new Map(aliases.map((a) => [a.from, a.to]));
    assert.equal(byName.get('icon'), 'createIcon');
    for (const d of defs) assert.equal(byName.get(d.name), `${d.name}Icon`, `${d.name} is not exported`);
    assert.equal(aliases.length, defs.length + 1);
  });

  it('uses only plain SVG shapes with string attributes', () => {
    const tags = new Set(['path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse']);
    for (const d of defs) {
      assert.ok(d.shapes.length > 0, d.name);
      for (const [tag, attrs] of d.shapes) {
        assert.ok(tags.has(tag), `${d.name}: <${tag}>`);
        for (const v of Object.values(attrs)) assert.equal(typeof v, 'string', d.name);
      }
    }
  });

  it('matches the shapes of the icon package it was copied from, while that package is installed', async (t) => {
    const dir = join(root, 'node_modules/lucide-react/dist/esm');
    if (!existsSync(dir)) return t.skip('package not installed');
    const index = readFileSync(join(dir, 'lucide-react.mjs'), 'utf8');
    const fileOf = {};
    for (const m of index.matchAll(/export \{([^}]*)\} from '\.\/icons\/([^']+)\.mjs'/g)) {
      for (const part of m[1].split(',')) fileOf[part.trim().replace(/^default as /, '')] = m[2];
    }
    for (const d of defs) {
      assert.ok(fileOf[d.name], `${d.name} is not in the package`);
      const { __iconData } = await import(pathToFileURL(join(dir, 'icons', `${fileOf[d.name]}.mjs`)).href);
      const expected = __iconData.node.map(([tag, { key: _key, ...attrs }]) => [tag, attrs]);
      assert.deepEqual(d.shapes, expected, d.name);
    }
  });
});

describe('docs icons', () => {
  it('do not import a third-party icon package', () => {
    const offenders = [...filesUnder(join(root, 'src')), ...filesUnder(join(root, 'packages/react/src'))].filter((f) => /from 'lucide-react'/.test(readFileSync(f, 'utf8')));
    assert.deepEqual(offenders, []);
  });
});
