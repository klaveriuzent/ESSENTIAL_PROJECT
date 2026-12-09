import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { averageHeight, buildOffsets, indexAt, visibleRange } from '@klaveriuzent/essential-ui-core/Table/virtualUtils.js';
import { toXlsxSheet } from '@klaveriuzent/essential-ui-core/Table/tableUtils.js';

describe('table virtual window', () => {
  it('builds running offsets', () => {
    assert.deepEqual([...buildOffsets([10, 20, 30])], [0, 10, 30, 60]);
  });

  it('finds the item at a position', () => {
    const o = buildOffsets([10, 20, 30]);
    assert.equal(indexAt(o, 0), 0);
    assert.equal(indexAt(o, 9.9), 0);
    assert.equal(indexAt(o, 10), 1);
    assert.equal(indexAt(o, 59), 2);
    assert.equal(indexAt(o, 500), 2);
    assert.equal(indexAt(buildOffsets([]), 5), 0);
  });

  it('windows 50 000 rows to a handful plus overscan', () => {
    const o = buildOffsets(new Array(50_000).fill(40));
    const r = visibleRange(o, 40 * 25_000 + 5, 400, 5);
    assert.equal(r.start, 25_000 - 5);
    assert.equal(r.end, 25_000 + 11 + 5);
    assert.equal(r.top, r.start * 40);
    assert.equal(r.top + (r.end - r.start) * 40 + r.bottom, 50_000 * 40);
  });

  it('clamps at both ends', () => {
    const o = buildOffsets(new Array(10).fill(40));
    assert.deepEqual(visibleRange(o, 0, 100, 2), { start: 0, end: 5, top: 0, bottom: 200 });
    const end = visibleRange(o, 10_000, 100, 2);
    assert.equal(end.end, 10);
    assert.equal(end.bottom, 0);
    assert.deepEqual(visibleRange(buildOffsets([]), 0, 100), { start: 0, end: 0, top: 0, bottom: 0 });
  });

  it('estimates unmeasured rows from the measured ones', () => {
    assert.equal(averageHeight(new Map(), 47), 47);
    assert.equal(averageHeight(new Map([['a', 30], ['b', 50]]), 47), 40);
  });
});

describe('table xlsx export', () => {
  it('keeps numbers and dates typed, uses titles and exportValue', () => {
    const d = new Date(2026, 0, 2);
    const cols = [
      { title: 'No. PO', dataIndex: 'no', width: 140 },
      { title: 'Total', dataIndex: 'total', exportNumFmt: '#,##0' },
      { title: 'Tanggal', dataIndex: 'date' },
      { title: 'Status', dataIndex: 'status', exportValue: (v) => v.toUpperCase() },
      { title: 'Aksi', render: () => 'x' },
    ];
    const sheet = toXlsxSheet(cols, [{ no: 'PO-1', total: 1500, date: d, status: 'open' }]);
    assert.deepEqual(sheet.rows[0], ['No. PO', 'Total', 'Tanggal', 'Status']);
    assert.deepEqual(sheet.rows[1], ['PO-1', 1500, d, 'OPEN']);
    assert.equal(sheet.columns[0].width, 20);
    assert.equal(sheet.columns[1].numFmt, '#,##0');
    assert.equal(sheet.header, true);
  });
});
