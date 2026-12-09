// The "packages used" table on the Getting Started page is built from package.json; this keeps its
// descriptions complete: every package needs an entry in both languages, and removed packages
// must not leave entries behind.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { PACKAGE_INFO, packageRows } from '../../src/docs/guides/packages.js';

// the same sources as PackageTable.jsx: runtime packages from the React package, development tools from the root
const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const { dependencies, peerDependencies } = read('../../packages/react/package.json');
const { devDependencies } = read('../../package.json');
const pkg = { dependencies, peerDependencies, devDependencies };
const names = [...new Set(Object.keys({ ...pkg.peerDependencies, ...pkg.dependencies, ...pkg.devDependencies }))];

describe('packages used (Getting Started)', () => {
  it('every package in package.json has a description in Indonesian and English', () => {
    const missing = names.filter((n) => !PACKAGE_INFO[n]?.id || !PACKAGE_INFO[n]?.en);
    assert.deepEqual(missing, [], 'add them to src/docs/guides/packages.js');
  });

  it('no description is left for a package that was removed', () => {
    const stale = Object.keys(PACKAGE_INFO).filter((n) => !names.includes(n));
    assert.deepEqual(stale, [], 'remove them from src/docs/guides/packages.js');
  });

  it('lists runtime packages first and each package once', () => {
    const rows = packageRows(pkg);
    assert.equal(rows.length, names.length);
    const firstDev = rows.findIndex((r) => !r.runtime);
    assert.ok(rows.slice(firstDev).every((r) => !r.runtime));
    assert.ok(rows.find((r) => r.name === 'react').peer);
  });
});
