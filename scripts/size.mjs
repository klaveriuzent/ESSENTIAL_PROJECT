// npm run size: what the packages cost an app, measured on the built packages (run npm run build:lib and
// npm run build:wc first). Each case bundles a tiny app with Vite (minified, react / react-dom / CSS left out,
// like an app that already has them) and checks the gzip size against its budget, so a change that breaks
// tree-shaking (for example an unmarked icon(), which pulled every icon into every app) fails CI.
// Raise a budget on purpose, in the same commit that explains why.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));

// gzip budgets in kB, about 10% above the size when the budget was set
const CASES = [
  { name: 'React: Button only', code: "import { Button } from '@klaveriuzent/essential-ui'; console.log(Button);", budget: 6 },
  { name: 'React: one icon only', code: "import { CheckIcon } from '@klaveriuzent/essential-ui'; console.log(CheckIcon);", budget: 1 },
  { name: 'React: Table', code: "import { Table } from '@klaveriuzent/essential-ui'; console.log(Table);", budget: 52 },
  { name: 'React: form fields', code: "import { Form, Input, Select, DatePicker } from '@klaveriuzent/essential-ui'; console.log(Form, Input, Select, DatePicker);", budget: 25 },
  { name: 'React: everything', code: "import * as all from '@klaveriuzent/essential-ui'; console.log(all);", budget: 370 },
  { name: 'Core: computeTax', code: "import { computeTax } from '@klaveriuzent/essential-ui-core'; console.log(computeTax);", budget: 2 },
];
const FILES = [{ name: 'Web Components: dist bundle', path: 'packages/wc/dist/essential-ui-wc.js', budget: 104 }]; // 104 since 0.6.0: + eui-background, eui-code-block (its highlighter), eui-anchor, eui-ribbon, eui-compare

for (const need of ['packages/react/lib/essential-ui.js', 'packages/core/lib/index.js', ...FILES.map((f) => f.path)]) {
  if (!existsSync(join(root, need))) {
    console.error(`${need} is missing: run npm run build:lib and npm run build:wc first`);
    process.exit(2);
  }
}

const kB = (n) => n / 1024;
const rows = [];
// inside the project, so the workspace packages resolve like they do for an app (their lib/, not src/)
const dir = mkdtempSync(join(root, 'node_modules', '.size-'));
try {
  for (const c of CASES) {
    const entry = join(dir, 'entry.js');
    writeFileSync(entry, c.code);
    const out = await build({
      configFile: false,
      root: dir,
      logLevel: 'silent',
      build: {
        write: false,
        minify: true,
        lib: { entry, formats: ['es'], fileName: 'out' },
        rolldownOptions: { external: (id) => /^(react|react-dom)(\/|$)/.test(id) || /\.css$/.test(id) || id.startsWith('@fontsource') },
      },
    });
    const code = [out].flat().flatMap((o) => o.output).filter((o) => o.type === 'chunk').map((o) => o.code).join('\n');
    rows.push({ name: c.name, bytes: Buffer.byteLength(code), gzip: gzipSync(code).length, budget: c.budget });
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
for (const f of FILES) {
  const code = readFileSync(join(root, f.path));
  rows.push({ name: f.name, bytes: code.length, gzip: gzipSync(code).length, budget: f.budget });
}

let failed = false;
for (const r of rows) {
  const over = kB(r.gzip) > r.budget;
  failed ||= over;
  console.log(`${over ? 'OVER' : 'ok  '}  ${r.name.padEnd(30)} ${kB(r.bytes).toFixed(1).padStart(7)} kB  gzip ${kB(r.gzip).toFixed(1).padStart(6)} kB  (budget ${r.budget} kB)`);
}
if (failed) {
  console.error('\nA bundle is over its budget: find what pulls in more code, or raise the budget in scripts/size.mjs on purpose.');
  process.exit(1);
}
