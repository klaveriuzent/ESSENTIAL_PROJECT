// npm run test:render -> vitest run, started from the project folder's real path.
// Windows: a terminal opened in "d:\..." (lower-case drive letter, as some editors do) would make Vitest
// load its test runner as "d:/..." but the test files' `import 'vitest'` as "D:/...": two copies, and
// every file fails with "Vitest failed to find the current suite". The real path has one spelling.
import { spawnSync } from 'node:child_process';
import process from 'node:process';
import { realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = realpathSync.native(fileURLToPath(new URL('../..', import.meta.url)));
const bin = join(root, 'node_modules', 'vitest', 'vitest.mjs');
const { status } = spawnSync(process.execPath, [bin, 'run', ...process.argv.slice(2)], { cwd: root, stdio: 'inherit' });
process.exit(status ?? 1);
