// Node flags for running repo code that reaches the core package straight from its TypeScript source
// (packages/core/src/*.ts) instead of its build (dist/):
//   --experimental-strip-types               run .ts files by removing the types (built in from Node 22.18;
//                                            the flag is still needed on 22.13-22.17 and harmless after)
//   --conditions=essential-ui-source         pick the "essential-ui-source" entries of packages/core exports
//   --disable-warning=ExperimentalWarning    keep the output clean on Node versions that still warn
// The one place they are written down: npm scripts run node through scripts/run-source.mjs, which adds them;
// scripts and tests that start another node process pass them on with withSourceFlags().
export const SOURCE_FLAGS = ['--experimental-strip-types', '--conditions=essential-ui-source', '--disable-warning=ExperimentalWarning'];

/** True when this process already runs with every source flag. */
export const hasSourceFlags = () => SOURCE_FLAGS.every((f) => process.execArgv.includes(f));

/** node arguments for a child process: the source flags, then `args` (a script and its arguments). */
export const withSourceFlags = (...args) => [...SOURCE_FLAGS, ...args];
