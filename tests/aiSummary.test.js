import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { chunksOf, inlineParts, plainText, toBlocks } from '@klaveriuzent/essential-ui-core/AISummary/aiSummaryUtils.js';

const collect = async (result) => {
  const out = [];
  for await (const c of chunksOf(result)) out.push(c);
  return out;
};

describe('AI summary helpers', () => {
  it('reads strings, promises, async iterables and readable streams', async () => {
    assert.deepEqual(await collect('abc'), ['abc']);
    assert.deepEqual(await collect(Promise.resolve('x')), ['x']);
    assert.deepEqual(await collect(null), []);
    async function* gen() {
      yield 'a';
      yield 'b';
    }
    assert.deepEqual(await collect(gen()), ['a', 'b']);
    const bytes = new ReadableStream({
      start(c) {
        c.enqueue(new TextEncoder().encode('he'));
        c.enqueue(new TextEncoder().encode('llo'));
        c.close();
      },
    });
    assert.equal((await collect(bytes)).join(''), 'hello');
  });

  it('splits light markdown into blocks', () => {
    const blocks = toBlocks('## Ringkasan\nPO untuk **3 barang**.\nTotal naik.\n\n- Qty 12\n- Harga turun\n1. Satu\n2. Dua');
    assert.deepEqual(blocks, [
      { type: 'heading', text: 'Ringkasan' },
      { type: 'paragraph', text: 'PO untuk **3 barang**. Total naik.' },
      { type: 'list', ordered: false, items: ['Qty 12', 'Harga turun'] },
      { type: 'list', ordered: true, items: ['Satu', 'Dua'] },
    ]);
  });

  it('marks bold spans and strips marks for copying', () => {
    assert.deepEqual(inlineParts('a **b** c'), [
      { text: 'a ', bold: false },
      { text: 'b', bold: true },
      { text: ' c', bold: false },
    ]);
    assert.equal(plainText('## T\n**x** y'), 'T\nx y');
  });
});
