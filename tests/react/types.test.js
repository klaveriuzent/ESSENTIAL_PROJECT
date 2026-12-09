import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { typeExportsBlock } from '../../packages/react/scripts/type-exports.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const read = (p) => readFileSync(join(root, p), 'utf8').replace(/\r\n/g, '\n');
const run = (...args) => spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8' });

describe('React type declarations', () => {
  it('are written from the source and work from strict TypeScript', { timeout: 400000 }, () => {
    // types/ comes from tsc (no `any`, no path into the core's src/); the app file compiles against it and the
    // core's published lib/ types, and its @ts-expect-error lines prove that mistakes are rejected
    const tsc = join(root, 'node_modules/typescript/bin/tsc');
    for (const step of [[join(root, 'scripts/build-ts.mjs'), 'core'], [join(root, 'packages/react/scripts/build-types.mjs')], [tsc, '-p', 'tests/types/react']]) {
      const r = run(...step);
      assert.equal(r.status, 0, `${relative(root, step.at(-1))}: ${r.stdout}${r.stderr}`);
    }
    const index = read('packages/react/types/index.d.ts');
    assert.match(index, /export \* from '\.\/components\/index\.js';/);
  });

  it('packages/react/src/components/index.ts exports the types of every component file (run node packages/react/scripts/type-exports.mjs)', () => {
    const index = read('packages/react/src/components/index.ts');
    assert.ok(index.includes(typeExportsBlock(index)), 'the type exports block of packages/react/src/components/index.ts is out of date');
  });

  it('the package.json of the React package points to them, and the library build writes them', () => {
    const pkg = JSON.parse(read('packages/react/package.json'));
    const { scripts } = JSON.parse(read('package.json'));
    assert.equal(pkg.types, './types/index.d.ts');
    assert.equal(pkg.exports['.'].types, './types/index.d.ts');
    assert.ok(pkg.files.includes('types'));
    assert.match(scripts['build:lib'], /npm run build -w packages\/react/);
    assert.match(pkg.scripts.build, /scripts\/build-types\.mjs/);
  });
});
