// Writes the type exports of packages/react/src/components/index.ts: every `export interface` / `export type` (and
// `export type { ... }` re-export) of the files index.ts already exports components from, so an app can
// `import type { ButtonProps, TableColumn } from '@klaveriuzent/essential-ui'`.
//   node packages/react/scripts/type-exports.mjs          rewrite the block
//   node packages/react/scripts/type-exports.mjs --check  exit 1 when the block is out of date (tests use this)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const indexFile = join(root, 'packages/react/src/components/index.ts');
const START = '// ---- Types (written by packages/react/scripts/type-exports.mjs; do not edit by hand) ----';
const END = '// ---- end of types ----';

/** Files index.ts exports from, in order, plus the shared helper modules of the components. */
function sourceFiles(index) {
  const files = [];
  for (const m of index.matchAll(/^export (?!type)[^;]*? from '(\.{1,2}\/[^']+\.tsx?)';/gm)) if (!files.includes(m[1])) files.push(m[1]);
  for (const extra of ['./ConfigProvider/componentProps.ts']) if (!files.includes(extra)) files.push(extra);
  return files;
}

/** Names exported as values by index.ts (a type of the same name would clash). */
function valueNames(index) {
  const names = new Set();
  const body = index.split(START)[0];
  for (const m of body.matchAll(/^export (?!type)\{([^}]*)\}/gm)) {
    for (const part of m[1].split(',')) {
      const name = part.trim().split(/\s+as\s+/).pop();
      if (name) names.add(name);
    }
  }
  return names;
}

/** Exported type names of one file: declarations and type re-exports. */
function typeNames(src) {
  const names = [];
  for (const m of src.matchAll(/^export (?:declare )?(?:interface|type) ([A-Za-z_$][\w$]*)/gm)) names.push(m[1]);
  for (const m of src.matchAll(/^export type \{([^}]*)\}/gm)) {
    for (const part of m[1].split(',')) {
      const name = part.trim().split(/\s+as\s+/).pop();
      if (name) names.push(name);
    }
  }
  return names;
}

export function typeExportsBlock(index = readFileSync(indexFile, 'utf8')) {
  const values = valueNames(index);
  const seen = new Set();
  const lines = [];
  for (const file of sourceFiles(index)) {
    const src = readFileSync(join(dirname(indexFile), file), 'utf8');
    const names = typeNames(src).filter((n) => !values.has(n) && !seen.has(n));
    if (!names.length) continue;
    names.forEach((n) => seen.add(n));
    lines.push(`export type { ${[...new Set(names)].sort().join(', ')} } from '${file}';`);
  }
  return [START, ...lines, END].join('\n');
}

function withBlock(index) {
  const block = typeExportsBlock(index);
  const at = index.indexOf(START);
  if (at === -1) return `${index.trimEnd()}\n\n${block}\n`;
  const end = index.indexOf(END, at);
  if (end === -1) throw new Error(`${relative(root, indexFile)}: "${START}" without "${END}"`);
  return index.slice(0, at) + block + index.slice(end + END.length);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const index = readFileSync(indexFile, 'utf8');
  const next = withBlock(index);
  if (process.argv.includes('--check')) {
    if (next !== index) {
      console.error(`${relative(root, indexFile)}: type exports are out of date; run node packages/react/scripts/type-exports.mjs`);
      process.exit(1);
    }
    console.log('React type exports are up to date.');
  } else {
    writeFileSync(indexFile, next);
    console.log(`Wrote the type exports of ${relative(root, indexFile)}.`);
  }
}
