// Every docs demo (src/docs/demos/<page>/<NN>-<name>.jsx), for the tests that render all of them
// (ssr.test.jsx, strictMode.test.jsx). Each entry: { id, load, props }, where props are the demo's
// preview controls at their starting values (the docs page passes them the same way).
import { parse, parseControl } from '../../../src/docs/demoMeta.js';

const modules = import.meta.glob(['/src/docs/demos/*/*.jsx', '!/src/docs/demos/*/_*.jsx']);
const sources = import.meta.glob(['/src/docs/demos/*/*.jsx', '!/src/docs/demos/*/_*.jsx'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

export const demos = Object.keys(modules)
  .sort()
  .map((path) => {
    const id = path.match(/\/demos\/(.+)\.jsx$/)[1];
    const { meta } = parse(sources[path]);
    const props = {};
    for (const control of (meta.controls ?? []).map(parseControl)) if (control) props[control.name] = control.initial;
    return { id, load: modules[path], props };
  });
