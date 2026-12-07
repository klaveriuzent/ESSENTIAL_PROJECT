import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { aggregate, exportCell, exportColumns, groupRows, toCsv } from '@klaveriuzent/essential-ui-core/Table/tableUtils.js';

const rows = [
  { po: 'PO-1', vendor: 'PT Alfa Jaya', amount: 100 },
  { po: 'PO-2', vendor: 'CV Echo', amount: 50 },
  { po: 'PO-3', vendor: 'PT Alfa Jaya', amount: 25 },
  { po: 'PO-4', vendor: 'CV Echo', amount: null },
];

describe('groupRows', () => {
  it('groups by a dataIndex in order of first appearance', () => {
    const groups = groupRows(rows, 'vendor');
    assert.deepEqual(groups.map((g) => g.key), ['PT Alfa Jaya', 'CV Echo']);
    assert.deepEqual(groups[0].rows.map((r) => r.po), ['PO-1', 'PO-3']);
  });
  it('accepts a function', () => {
    const groups = groupRows(rows, (r) => (r.amount >= 50 ? 'big' : 'small'));
    assert.deepEqual(groups.map((g) => [g.key, g.rows.length]), [['big', 2], ['small', 2]]);
  });
});

describe('aggregate', () => {
  const col = (how) => ({ dataIndex: 'amount', aggregate: how });
  it('sums, averages and finds min / max, skipping blanks', () => {
    assert.equal(aggregate(rows, col('sum')), 175);
    assert.equal(aggregate(rows, col('avg')), 175 / 3);
    assert.equal(aggregate(rows, col('min')), 25);
    assert.equal(aggregate(rows, col('max')), 100);
  });
  it('counts every row', () => assert.equal(aggregate(rows, col('count')), 4));
  it('takes a function and is undefined without an aggregate', () => {
    assert.equal(aggregate(rows, col((list) => list.length * 2)), 8);
    assert.equal(aggregate(rows, { dataIndex: 'amount' }), undefined);
    assert.equal(aggregate([], col('avg')), undefined);
  });
});

describe('export', () => {
  const columns = [
    { title: 'PO', dataIndex: 'po' },
    { title: 'Vendor', dataIndex: 'vendor' },
    { title: 'Amount', dataIndex: 'amount', exportValue: (v) => v ?? 0 },
    { title: 'Actions', key: 'actions', render: () => 'x' },
  ];
  it('skips columns without data', () => assert.deepEqual(exportColumns(columns).map((c) => c.title), ['PO', 'Vendor', 'Amount']));
  it('uses exportValue and blanks objects', () => {
    assert.equal(exportCell(rows[3], columns[2], 3), 0);
    assert.equal(exportCell({ po: { a: 1 } }, columns[0], 0), '');
  });
  it('writes CSV with quoting', () => {
    const csv = toCsv(columns, [{ po: 'PO-9', vendor: 'PT "Quote", Tbk', amount: 1.5 }]);
    assert.equal(csv, 'PO,Vendor,Amount\r\nPO-9,"PT ""Quote"", Tbk",1.5');
  });
  it('can use a semicolon', () => {
    assert.equal(toCsv(columns.slice(0, 2), rows.slice(0, 1), ';'), 'PO;Vendor\r\nPO-1;PT Alfa Jaya');
  });
});
