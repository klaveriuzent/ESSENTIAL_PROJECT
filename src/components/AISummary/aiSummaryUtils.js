/*
 * Helpers for AISummary, kept free of React so tests/aiSummary.test.js can run them.
 */

/**
 * Turns whatever onGenerate returned into an async iterator of text chunks:
 * a string, a Promise of a string, an async iterable of strings (streaming), or a ReadableStream
 * of strings / bytes (e.g. fetch(...).body).
 */
export async function* chunksOf(result) {
  const value = await result;
  if (value == null) return;
  if (typeof value === 'string') {
    yield value;
    return;
  }
  if (typeof value.getReader === 'function') {
    const reader = value.getReader();
    const decoder = new TextDecoder();
    try {
      for (;;) {
        const { done, value: chunk } = await reader.read();
        if (done) break;
        yield typeof chunk === 'string' ? chunk : decoder.decode(chunk, { stream: true });
      }
    } finally {
      reader.releaseLock?.();
    }
    return;
  }
  if (typeof value[Symbol.asyncIterator] === 'function' || typeof value[Symbol.iterator] === 'function') {
    for await (const chunk of value) if (chunk != null) yield String(chunk);
    return;
  }
  yield String(value);
}

/** **bold** spans of one line: [{ text, bold }]. */
export function inlineParts(line) {
  const out = [];
  const re = /\*\*([^*]+)\*\*/g;
  let pos = 0;
  let m;
  while ((m = re.exec(line))) {
    if (m.index > pos) out.push({ text: line.slice(pos, m.index), bold: false });
    out.push({ text: m[1], bold: true });
    pos = m.index + m[0].length;
  }
  if (pos < line.length) out.push({ text: line.slice(pos), bold: false });
  return out;
}

/**
 * Light markdown of a summary into blocks: { type: 'heading' | 'paragraph', text } and
 * { type: 'list', ordered, items: [text] }. Enough for what summaries usually hold; no HTML.
 */
export function toBlocks(text) {
  const blocks = [];
  let para = [];
  const endPara = () => {
    if (para.length) blocks.push({ type: 'paragraph', text: para.join(' ') });
    para = [];
  };
  for (const raw of String(text ?? '').replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim();
    if (!line) {
      endPara();
      continue;
    }
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    const bullet = line.match(/^[-*•]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    if (heading) {
      endPara();
      blocks.push({ type: 'heading', text: heading[1] });
    } else if (bullet || numbered) {
      endPara();
      const ordered = Boolean(numbered);
      const last = blocks[blocks.length - 1];
      const item = (bullet ?? numbered)[1];
      if (last?.type === 'list' && last.ordered === ordered) last.items.push(item);
      else blocks.push({ type: 'list', ordered, items: [item] });
    } else para.push(line);
  }
  endPara();
  return blocks;
}

/** Plain text of a summary for the clipboard: markdown marks removed. */
export const plainText = (text) =>
  String(text ?? '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .trim();
