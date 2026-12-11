import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { groupCommands, matchHotkey, nextEnabled, parseHotkey, rankCommands, shortcutKeys, subsequence } from '@klaveriuzent/essential-ui-core/CommandPalette/command.js';

const items = [
  { key: 'a', label: 'Purchase Request baru', keywords: ['pr'], group: 'Buat' },
  { key: 'b', label: 'Daftar Purchase Order', keywords: ['po'], group: 'Halaman' },
  { key: 'c', label: 'Dashboard', description: 'Ringkasan pembelian', group: 'Halaman' },
  { key: 'd', label: 'Pengaturan', disabled: true },
];

describe('rankCommands', () => {
  it('empty query keeps the given order', () => {
    assert.deepEqual(
      rankCommands(items, '').map((m) => m.item.key),
      ['a', 'b', 'c', 'd']
    );
  });

  it('start of label > start of a word > keyword > description > letters in order', () => {
    assert.deepEqual(
      rankCommands(items, 'purchase').map((m) => m.item.key),
      ['a', 'b']
    );
    assert.equal(rankCommands(items, 'purchase')[1].score, 80);
    assert.deepEqual(rankCommands(items, 'po').map((m) => m.item.key), ['b']);
    assert.equal(rankCommands(items, 'pembelian')[0].item.key, 'c');
    assert.equal(rankCommands(items, 'dsbd')[0].item.key, 'c');
    assert.deepEqual(rankCommands(items, 'zzz'), []);
  });

  it('several words must all match; ranges point into the label', () => {
    assert.deepEqual(rankCommands(items, 'order daftar').map((m) => m.item.key), ['b']);
    assert.deepEqual(rankCommands(items, 'dash')[0].range, [0, 4]);
    assert.equal(rankCommands(items, '', 2).length, 2);
  });

  it('accents are ignored', () => {
    assert.equal(rankCommands([{ key: 'x', label: 'Café' }], 'cafe').length, 1);
  });
});

describe('helpers', () => {
  it('groups keep the order they first appear in', () => {
    const groups = groupCommands(rankCommands(items, ''));
    assert.deepEqual(groups.map((g) => g.group), ['Buat', 'Halaman', '']);
    assert.equal(groups[1].matches.length, 2);
  });

  it('nextEnabled skips disabled entries and wraps', () => {
    const list = [{}, { disabled: true }, {}];
    assert.equal(nextEnabled(list, 0, 1), 2);
    assert.equal(nextEnabled(list, 2, 1), 0);
    assert.equal(nextEnabled(list, 0, -1), 2);
    assert.equal(nextEnabled([{ disabled: true }], 0, 1), -1);
  });

  it('subsequence', () => {
    assert.equal(subsequence('purchase', 'pcs'), true);
    assert.equal(subsequence('purchase', 'zp'), false);
  });

  it('hotkeys: mod is Ctrl, or Cmd on a Mac', () => {
    const k = parseHotkey('Mod+K');
    const ev = (o) => ({ key: 'k', ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...o });
    assert.equal(matchHotkey(ev({ ctrlKey: true }), k), true);
    assert.equal(matchHotkey(ev({ metaKey: true }), k), false);
    assert.equal(matchHotkey(ev({ metaKey: true }), k, true), true);
    assert.equal(matchHotkey(ev({ ctrlKey: true, shiftKey: true }), k), false);
    assert.equal(matchHotkey(ev({ key: '/' }), parseHotkey('/')), true);
    assert.equal(parseHotkey(''), null);
  });

  it('shortcut keys for display', () => {
    assert.deepEqual(shortcutKeys('mod+shift+n'), ['Ctrl', 'Shift', 'N']);
    assert.deepEqual(shortcutKeys('mod+k', true), ['⌘', 'K']);
  });
});
