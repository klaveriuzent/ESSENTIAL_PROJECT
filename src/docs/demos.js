/*
 * Collects every demo file in src/docs/demos/<page>/<name>.jsx automatically.
 *
 * Each demo file starts with a comment like this:
 *   /**
 *    * title: Judul demo              <- Indonesian
 *    * title.en: Demo title           <- English
 *    * description: Penjelasan singkat
 *    * description.en: Short explanation
 *    * iframe: 480                    <- optional: render inside a 480px-high iframe
 *    *\/
 * Demos are ordered by file name, so prefix them with a number: 01-basic.jsx, 02-sizes.jsx
 */
// Files starting with _ (e.g. _data.js) are helpers, not demos.
const modules = import.meta.glob(['./demos/*/*.jsx', '!./demos/*/_*.jsx'], { eager: true });
const sources = import.meta.glob(['./demos/*/*.jsx', '!./demos/*/_*.jsx'], { eager: true, query: '?raw', import: 'default' });

function parse(raw) {
  const match = raw.match(/^\/\*\*([\s\S]*?)\*\/\s*/);
  const meta = {};
  if (match) {
    for (const line of match[1].split(/\r?\n/)) {
      const kv = line.replace(/^\s*\*\s?/, '').match(/^([\w.]+):\s*(.*)$/);
      if (kv) meta[kv[1]] = kv[2].trim();
    }
  }
  return { meta, code: (match ? raw.slice(match[0].length) : raw).trimEnd() };
}

/** { id, en } text from `key` and `key.en`; falls back to whichever exists. */
function bilingual(meta, key) {
  const id = meta[key] ?? meta[`${key}.en`];
  if (id === undefined) return undefined;
  return { id, en: meta[`${key}.en`] ?? id };
}

export const demos = Object.keys(modules)
  .sort()
  .map((path) => {
    const [, page, file] = path.match(/\.\/demos\/([^/]+)\/([^/]+)\.jsx$/);
    const { meta, code } = parse(sources[path]);
    return {
      id: `${page}/${file}`,
      page,
      title: bilingual(meta, 'title') ?? file,
      description: bilingual(meta, 'description'),
      iframe: meta.iframe ? Number(meta.iframe) : null,
      code,
      Component: modules[path].default,
    };
  });

export const demosFor = (page) => demos.filter((d) => d.page === page);
export const findDemo = (id) => demos.find((d) => d.id === id);
