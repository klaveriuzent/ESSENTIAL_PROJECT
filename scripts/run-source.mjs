// node scripts/run-source.mjs <node arguments...>: runs node with the source flags of scripts/node-flags.mjs
// added in front, so code that reads the packages from their TypeScript source runs without spelling the
// flags out. The npm scripts use it, for example:
//   node scripts/run-source.mjs --test "tests/*/*.test.js"      (npm run test:unit)
//   node ../../scripts/run-source.mjs scripts/element-types.mjs  (npm run build in packages/wc)
// The exit code is the child's.
import { spawn } from 'node:child_process';
import process from 'node:process';
import { withSourceFlags } from './node-flags.mjs';

const args = process.argv.slice(2);
if (!args.length) {
  console.error('usage: node scripts/run-source.mjs <script or node flags> [arguments...]');
  process.exit(2);
}
const child = spawn(process.execPath, withSourceFlags(...args), { stdio: 'inherit' });
// a stop signal for the runner stops the child too; the runner exits when the child does
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('exit', (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
