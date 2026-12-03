/*
 * @mentions in plain comment text: "@Rina Wati please check". Names may contain spaces, so a mention is
 * matched against the known names (the longest one wins).
 */

/** The @word being typed before the caret: { start, query }, or null when the caret is not in a mention. */
export function mentionQuery(text, caret = text.length) {
  const before = text.slice(0, caret);
  const at = before.lastIndexOf('@');
  if (at < 0 || (at > 0 && !/\s/.test(before[at - 1]))) return null;
  const query = before.slice(at + 1);
  if (/[\n@]/.test(query) || /\s\s/.test(query) || query.length > 30) return null;
  return { start: at, query };
}

/** Replaces the typed query with "@Name "; returns the new text and caret position. */
export function insertMention(text, query, name, caret = text.length) {
  const head = `${text.slice(0, query.start)}@${name} `;
  return { text: head + text.slice(caret).replace(/^ /, ''), caret: head.length };
}

/** Names whose start matches the query (then names containing it), case-insensitive. */
export function matchNames(names, query, limit = 6) {
  const q = query.trim().toLowerCase();
  const starts = names.filter((n) => n.toLowerCase().startsWith(q) || n.toLowerCase().split(/\s+/).some((w) => w.startsWith(q)));
  const contains = names.filter((n) => !starts.includes(n) && n.toLowerCase().includes(q));
  return [...starts, ...contains].slice(0, limit);
}

/** Splits text into [{ text } | { mention: name }] using the known names. */
export function parseMentions(text, names = []) {
  const sorted = [...new Set(names)].sort((a, b) => b.length - a.length);
  const out = [];
  let plain = '';
  let i = 0;
  while (i < text.length) {
    if (text[i] === '@' && (i === 0 || /\s/.test(text[i - 1]))) {
      const rest = text.slice(i + 1);
      const name = sorted.find((n) => rest.toLowerCase().startsWith(n.toLowerCase()) && !/[\p{L}\p{N}]/u.test(rest[n.length] ?? ''));
      if (name) {
        if (plain) out.push({ text: plain });
        plain = '';
        out.push({ mention: name });
        i += name.length + 1;
        continue;
      }
    }
    plain += text[i];
    i += 1;
  }
  if (plain) out.push({ text: plain });
  return out;
}

/** The names mentioned in text, once each. */
export const mentionsIn = (text, names) => [...new Set(parseMentions(text, names).filter((s) => s.mention).map((s) => s.mention))];
