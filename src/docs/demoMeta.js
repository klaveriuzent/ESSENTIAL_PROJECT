/*
 * Reads the metadata comment at the top of a demo file (title, description, iframe, control).
 * Kept apart from demos.js (which uses Vite's import.meta.glob) so tests/demoMeta.test.js can run it.
 */
export function parse(raw) {
  const match = raw.match(/^\/\*\*([\s\S]*?)\*\/\s*/);
  const meta = {};
  if (match) {
    for (const line of match[1].split(/\r?\n/)) {
      const kv = line.replace(/^\s*\*\s?/, '').match(/^([\w.]+):\s*(.*)$/);
      if (!kv) continue;
      if (kv[1] === 'control') (meta.controls ??= []).push(kv[2].trim());
      else meta[kv[1]] = kv[2].trim();
    }
  }
  return { meta, code: (match ? raw.slice(match[0].length) : raw).trimEnd() };
}

/** "name = a | b | c" -> buttons; "name = boolean [on|off]" -> a switch. */
export function parseControl(text) {
  const m = text.match(/^(\w+)\s*=\s*(.+)$/);
  if (!m) return null;
  const [, name, rest] = m;
  const bool = rest.match(/^boolean(?:\s+(on|off))?$/);
  if (bool) return { name, type: 'boolean', initial: bool[1] === 'on' };
  // "403 | 404* | 500": the starred option is selected at the start, otherwise the first one
  const raw = rest.split('|').map((o) => o.trim()).filter(Boolean);
  const options = raw.map((o) => o.replace(/\*$/, ''));
  const starred = raw.findIndex((o) => o.endsWith('*'));
  return { name, type: 'options', options, initial: options[Math.max(0, starred)] };
}

/** { id, en } text from `key` and `key.en`; falls back to whichever exists. */
export function bilingual(meta, key) {
  const id = meta[key] ?? meta[`${key}.en`];
  if (id === undefined) return undefined;
  return { id, en: meta[`${key}.en`] ?? id };
}
