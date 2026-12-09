import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { countText, dayLabel, groupMessages, linkSegments, listTime, matchConversations, pinnedFirst } from '@klaveriuzent/essential-ui-core/Chat/chatUtils.js';

const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
const now = at(9, 15);

describe('groupMessages', () => {
  const msgs = [
    { key: 1, author: 'Rina', time: at(8, 9, 0) },
    { key: 2, author: 'Rina', time: at(8, 9, 2) },
    { key: 3, author: { name: 'Budi' }, time: at(8, 9, 3) },
    { key: 4, author: 'Budi', time: at(8, 9, 30) },
    { key: 5, author: 'Budi', time: at(9, 8, 0) },
    { key: 6, type: 'system', author: 'Budi', time: at(9, 8, 1) },
    { key: 7, author: 'Budi', time: at(9, 8, 2) },
  ];
  const rows = groupMessages(msgs);
  const flags = rows.map((r) => (r.type === 'message' ? `${r.key}:${r.first ? 'F' : '-'}${r.last ? 'L' : '-'}` : r.type));

  it('puts a divider before each day', () => {
    assert.equal(rows.filter((r) => r.type === 'day').length, 2);
    assert.equal(rows[0].type, 'day');
  });
  it('joins messages of one sender within the gap', () => {
    assert.deepEqual(flags, ['day', '1:F-', '2:-L', '3:FL', '4:FL', 'day', '5:FL', '6:FL', '7:FL']);
  });
  it('takes its own gap', () => {
    const r = groupMessages(msgs.slice(2, 4), { gap: 60 * 6e4 }).filter((x) => x.type === 'message');
    assert.deepEqual(r.map((x) => [x.first, x.last]), [[true, false], [false, true]]);
  });
  it('puts the unread line before the given message and starts a new run there', () => {
    const r = groupMessages(msgs.slice(0, 2), { unreadFrom: 2 });
    assert.deepEqual(r.map((x) => x.type), ['day', 'message', 'unread', 'message']);
    assert.equal(r[3].first, true);
    assert.equal(r[1].last, true);
  });
  it('skips invalid times and keeps day keys unique when days repeat', () => {
    const r = groupMessages([
      { key: 1, author: 'X', time: 'garbage' },
      { key: 2, author: 'X', time: at(8, 9) },
      { key: 3, author: 'X', time: at(9, 9) },
      { key: 4, author: 'X', time: at(8, 10) },
    ]);
    const keys = r.map((x) => x.key);
    assert.equal(new Set(keys).size, keys.length);
    assert.equal(r.filter((x) => x.type === 'day').length, 3);
    assert.equal(r[0].type, 'message');
  });
  it('compares the unread key as text', () => {
    assert.deepEqual(groupMessages([{ key: 1, author: 'X' }, { key: 2, author: 'X' }], { unreadFrom: '2' }).map((x) => x.type), ['message', 'unread', 'message']);
  });
  it('handles messages without a time', () => {
    const r = groupMessages([{ key: 'a', author: 'X' }, { key: 'b', author: 'X' }]);
    assert.deepEqual(r.map((x) => x.type), ['message', 'message']);
    assert.equal(r[1].first, false);
  });
});

describe('dayLabel / listTime', () => {
  const texts = { today: 'Hari ini', yesterday: 'Kemarin' };
  it('names the nearest days', () => {
    assert.equal(dayLabel(at(9, 8), now, 'id', texts), 'Hari ini');
    assert.equal(dayLabel(at(8, 8), now, 'id', texts), 'Kemarin');
    assert.equal(dayLabel(at(7, 8), now, 'en'), 'Monday');
  });
  it('gives a date for older days, with the year only for other years', () => {
    assert.equal(dayLabel(at(1, 8), now, 'en'), 'Dec 1');
    assert.match(dayLabel(new Date(2025, 0, 5), now, 'en'), /2025/);
  });
  it('lists today as a clock time', () => {
    assert.match(listTime(at(9, 8, 5), now, 'en'), /^8:05/);
    assert.equal(listTime(at(8, 8), now, 'id', texts), 'Kemarin');
    assert.equal(listTime(at(7, 8), now, 'en'), 'Mon');
  });
});

describe('conversations', () => {
  const items = [
    { key: 1, title: 'Rina Wati', description: 'Quotation attached' },
    { key: 2, title: 'PR-2026-0012', description: 'Office chairs', pinned: true },
    { key: 3, title: 'Gudang', description: 'Stock opname done' },
  ];
  it('matches every word in title or description', () => {
    assert.deepEqual(matchConversations(items, 'office PR').map((x) => x.key), [2]);
    assert.deepEqual(matchConversations(items, '  ').map((x) => x.key), [1, 2, 3]);
    assert.deepEqual(matchConversations(items, 'zzz'), []);
  });
  it('puts pinned ones first', () => {
    assert.deepEqual(pinnedFirst(items).map((x) => x.key), [2, 1, 3]);
  });
  it('finds http(s) links only, without trailing punctuation', () => {
    assert.deepEqual(linkSegments('see https://x.id/a?b=1. ok'), [{ text: 'see ' }, { text: 'https://x.id/a?b=1', url: 'https://x.id/a?b=1' }, { text: '. ok' }]);
    assert.deepEqual(linkSegments('(http://a.b)'), [{ text: '(' }, { text: 'http://a.b', url: 'http://a.b' }, { text: ')' }]);
    assert.deepEqual(linkSegments('javascript:alert(1) data:x'), [{ text: 'javascript:alert(1) data:x' }]);
    assert.deepEqual(linkSegments(''), []);
    assert.deepEqual(linkSegments('see https://w.org/Foo_(bar).'), [{ text: 'see ' }, { text: 'https://w.org/Foo_(bar)', url: 'https://w.org/Foo_(bar)' }, { text: '.' }]);
    assert.deepEqual(linkSegments('type https://... here'), [{ text: 'type https://... here' }]);
  });
  it('caps the counter', () => {
    assert.equal(countText(0), '');
    assert.equal(countText(5), '5');
    assert.equal(countText(150), '99+');
  });
});
