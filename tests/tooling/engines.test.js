// Keeps the Node.js prerequisite in step with node_modules: package.json "engines" must be accepted by
// every installed package, and the guides must name the same minimum versions. When an update raises
// a package's Node requirement, `npm test` fails here, so the docs cannot go stale silently.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const pkg = JSON.parse(read('package.json'));
const lock = JSON.parse(read('package-lock.json'));

// Minimal semver range check for the forms used in "engines": ">=20", ">= 0.8.0", "^22.13.0",
// "~1.2", "20", "20 || >=22" and space-separated AND sets. Enough here, without a semver package.
const parse = (s) => s.split('.').map((n) => (n === 'x' || n === '*' ? undefined : Number(n)));
function cmp(a, b) {
  for (let i = 0; i < 3; i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) - (b[i] ?? 0);
  return 0;
}
function test(version, comparator) {
  const m = /^(\^|~|>=|<=|>|<|=)?v?([\dx*]+(?:\.[\dx*]+){0,2})$/.exec(comparator);
  if (!m) throw new Error(`unsupported range part "${comparator}"`);
  const [, op = '', raw] = m;
  const base = parse(raw);
  const c = cmp(version, base);
  switch (op) {
    case '>=': return c >= 0;
    case '>': return c > 0;
    case '<=': return c <= 0;
    case '<': return c < 0;
    case '^': return c >= 0 && version[0] === base[0];
    case '~': return c >= 0 && version[0] === base[0] && (base[1] === undefined || version[1] === base[1]);
    default: return base.every((n, i) => n === undefined || version[i] === n); // "20", "20.19", "=20.19.0"
  }
}
export function satisfies(version, range) {
  const v = parse(version);
  return range.split('||').some((alt) => {
    const parts = alt.trim().replace(/([<>=^~]+)\s+/g, '$1').split(/\s+/).filter(Boolean);
    return parts.length === 0 || parts.every((p) => test(v, p));
  });
}

// Lowest version of each alternative in our own range: "^20.19.0 || ^22.13.0 || >=24.0.0" -> 20.19.0, 22.13.0, 24.0.0
const minimums = pkg.engines.node.split('||').map((alt) => alt.trim().replace(/^[\^~>=v\s]+/, ''));

describe('satisfies', () => {
  it('reads the range forms used by packages', () => {
    assert.equal(satisfies('22.13.0', '^20.19.0 || ^22.13.0 || >=24'), true);
    assert.equal(satisfies('22.12.0', '^20.19.0 || ^22.13.0 || >=24'), false);
    assert.equal(satisfies('23.5.0', '^20.19.0 || ^22.13.0 || >=24'), false);
    assert.equal(satisfies('20.19.0', '>= 0.8.0'), true);
    assert.equal(satisfies('20.19.0', '20 || >=22'), true);
    assert.equal(satisfies('21.0.0', '20 || >=22'), false);
    assert.equal(satisfies('18.0.0', '>=18.18'), false);
  });
});

describe('Node.js prerequisite', () => {
  const installed = Object.entries(lock.packages).filter(
    ([path, meta]) => path && meta.engines?.node && existsSync(new URL(`../../${path}`, import.meta.url))
  );

  it('every installed package accepts the minimum versions in package.json "engines"', () => {
    const problems = [];
    for (const min of minimums) {
      for (const [path, meta] of installed) {
        if (!satisfies(min, meta.engines.node)) problems.push(`Node ${min}: ${path.replace(/^.*node_modules\//, '')} needs ${meta.engines.node}`);
      }
    }
    assert.deepEqual(problems, [], 'raise "engines" in package.json and the Prerequisites in the guides');
  });

  it('both guides name the same minimum versions', () => {
    for (const guide of ['src/docs/guides/Memulai.jsx', 'src/docs/guides/GettingStarted.jsx']) {
      const text = read(guide);
      for (const min of minimums) {
        const short = min.replace(/\.0$/, ''); // 22.13.0 -> 22.13, 24.0.0 -> 24.0 -> checked as "24"
        assert.ok(text.includes(short.replace(/\.0$/, '')), `${guide} should mention Node ${short}`);
      }
    }
  });
});
