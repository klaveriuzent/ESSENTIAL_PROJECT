import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import Table from '@/components/Table/Table.jsx';
import EditableGrid from '@/components/EditableGrid/EditableGrid.jsx';

const ITEMS = [
  { key: 'a', code: 'BRG-001', stock: 40, min: 10 },
  { key: 'b', code: 'BRG-002', stock: 4, min: 10 },
  { key: 'c', code: 'BRG-003', stock: 0, min: 5 },
];
const bodyRows = () => within(screen.getAllByRole('rowgroup')[1]).getAllByRole('row');

describe('Table rowClassName', () => {
  it('a function gives each row its own classes, after the built-in ones', () => {
    render(
      <Table
        columns={[{ title: 'Kode', dataIndex: 'code' }, { title: 'Stok', dataIndex: 'stock' }]}
        dataSource={ITEMS}
        pagination={false}
        rowClassName={(r, i) => (r.stock < r.min ? `low row-${i}` : '')}
      />
    );
    const rows = bodyRows();
    expect(rows[0].className).not.toContain('low');
    expect(rows[1].className).toContain('low row-1');
    expect(rows[2].className).toContain('low row-2');
  });

  it('a string applies to every row; fixed cells repeat the row background and selection stays', () => {
    render(
      <Table
        columns={[{ title: 'Kode', dataIndex: 'code', fixed: 'left', width: 100 }, { title: 'Stok', dataIndex: 'stock' }]}
        dataSource={ITEMS}
        pagination={false}
        rowClassName="bg-warning/10"
        rowSelection={{ selectedRowKeys: ['b'] }}
        scroll={{ x: 600 }}
      />
    );
    const rows = bodyRows();
    rows.forEach((r) => expect(r.className).toContain('bg-warning/10'));
    expect(rows[1]).toHaveAttribute('aria-selected', 'true');
    const fixedCell = within(rows[1]).getByText('BRG-002').closest('td');
    expect(fixedCell.className).toContain('sticky');
    expect(fixedCell.className).toContain('before:bg-inherit');
  });
});

describe('EditableGrid cellStatus and required(row)', () => {
  const columns = [
    { key: 'item', title: 'Barang', readOnly: true },
    { key: 'diff', title: 'Selisih', type: 'number', readOnly: true, cellStatus: (v) => (v > 0 ? 'success' : v < 0 ? 'error' : undefined) },
    { key: 'reason', title: 'Alasan', required: (row) => (row.diff ? 'Alasan wajib bila ada selisih' : false) },
  ];
  const rows = [
    { key: 'r1', item: 'Kertas', diff: -2, reason: null },
    { key: 'r2', item: 'Map', diff: 3, reason: 'Salah catat' },
    { key: 'r3', item: 'Tinta', diff: 0, reason: null },
  ];

  it('marks the empty reason cell of a row with a difference, with its message for screen readers', () => {
    render(<EditableGrid columns={columns} value={rows} aria-label="Lembar hitung" />);
    const reasons = screen.getAllByRole('gridcell').filter((c) => c.getAttribute('aria-colindex') === '4');
    expect(reasons[0]).toHaveAttribute('aria-invalid', 'true');
    expect(reasons[0]).toHaveAttribute('aria-description', 'Alasan wajib bila ada selisih');
    expect(reasons[1]).not.toHaveAttribute('aria-invalid');
    expect(reasons[2]).not.toHaveAttribute('aria-invalid');
    // a conditional rule shows no asterisk in the header
    expect(screen.getByRole('columnheader', { name: 'Alasan' }).textContent).toBe('Alasan');
  });

  it('colors cells by status', () => {
    render(<EditableGrid columns={columns} value={rows} aria-label="Lembar hitung" />);
    const diffs = screen.getAllByRole('gridcell').filter((c) => c.getAttribute('aria-colindex') === '3');
    expect(diffs[0].className).toContain('bg-danger/10');
    expect(diffs[1].className).toContain('bg-success/10');
    expect(diffs[2].className).not.toMatch(/bg-(danger|success)\/10/);
  });
});
