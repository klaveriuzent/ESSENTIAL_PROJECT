// Table customization: className / style / classNames / styles, data-slot on its parts, ConfigProvider
// `components` presets, and the row / cell hooks (rowClassName, onRow, onHeaderRow, column onCell / onHeaderCell).
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Table from '@/components/Table/Table.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const parts = (root, name) => [...root.querySelectorAll(`[data-slot="${name}"]`)];

const data = [
  { key: 1, item: 'Office chairs', qty: 4, status: 'Overdue' },
  { key: 2, item: 'Printer toner', qty: 10, status: 'Open' },
  { key: 3, item: 'Safety helmets', qty: 25, status: 'Open' },
];
const columns = [
  { title: 'Item', dataIndex: 'item', sorter: true },
  { title: 'Qty', dataIndex: 'qty', align: 'right', filters: [{ text: '4', value: 4 }] },
  { title: 'Status', dataIndex: 'status' },
];

describe('Table', () => {
  it('marks its parts', () => {
    const { container } = render(
      <Table
        dataSource={data}
        columns={columns}
        rowSelection={{}}
        title={() => 'Orders'}
        footer={() => 'End'}
        summary={() => null}
        columnChooser
      />
    );
    for (const name of ['table', 'table-title', 'table-toolbar', 'table-container', 'table-scroll', 'table-table', 'table-thead', 'table-header-row', 'table-tbody', 'table-footer', 'table-summary', 'table-sorter', 'table-filter']) {
      expect(part(container, name), name).not.toBeNull();
    }
    expect(parts(container, 'table-header-cell')).toHaveLength(3);
    expect(parts(container, 'table-row')).toHaveLength(3);
    expect(parts(container, 'table-cell')).toHaveLength(9);
    expect(parts(container, 'table-selection')).toHaveLength(4); // header + 3 rows
  });

  it('takes className / style / classNames / styles; rest reaches the root', () => {
    const { container } = render(
      <Table
        dataSource={data}
        columns={columns}
        rowSelection={{}}
        pagination={{ pageSize: 2 }}
        id="t1"
        data-testid="orders"
        className="text-xs"
        style={{ width: 500 }}
        classNames={{ thead: 'bg-primary', 'header-cell': 'text-sm', cell: 'px-0', row: 'font-medium', selection: 'w-8', container: 'rounded-none', pagination: 'py-0' }}
        styles={{ cell: { color: 'red' }, row: { height: 40 }, table: { minWidth: 300 } }}
      />
    );
    const root = part(container, 'table');
    expect(root.id).toBe('t1');
    expect(root.dataset.testid).toBe('orders');
    expect(root.style.width).toBe('500px');
    expect(root.className).toContain('text-xs');
    expect(root.className).not.toContain('text-sm');
    expect(part(container, 'table-thead').className).toContain('bg-primary');
    expect(part(container, 'table-thead').className).not.toMatch(/(^|\s)bg-page(\s|$)/); // dark: variant stays
    const th = part(container, 'table-header-cell');
    expect(th.className).toContain('text-sm');
    expect(th.className).not.toContain('text-xs');
    const cell = part(container, 'table-cell');
    expect(cell.className).toContain('px-0');
    expect(cell.className).not.toMatch(/\bpx-4\b/);
    expect(cell.style.color).toBe('red');
    const row = part(container, 'table-row');
    expect(row.className).toContain('font-medium');
    expect(row.style.height).toBe('40px');
    // the selection cells take the cell part and their own part
    const sel = parts(container, 'table-selection')[1];
    expect(sel.className).toContain('w-8');
    expect(sel.className).toContain('px-0');
    expect(part(container, 'table-container').className).toContain('rounded-none');
    expect(part(container, 'table-container').className).not.toContain('rounded-md');
    expect(part(container, 'table-table').style.minWidth).toBe('300px');
    const pager = container.querySelector('.py-0');
    expect(pager).not.toBeNull();
  });

  it('marks the empty cell and takes its class', () => {
    const { container } = render(<Table dataSource={[]} columns={columns} classNames={{ empty: 'py-12' }} />);
    const empty = part(container, 'table-empty');
    expect(empty.className).toContain('py-12');
    expect(empty.className).not.toContain('py-6');
  });

  it('takes defaults from ConfigProvider components; own props still win', () => {
    const { container } = render(
      <ConfigProvider components={{ Table: { size: 'small', bordered: true, classNames: { cell: 'text-xs' } } }}>
        <Table dataSource={data} columns={columns} />
        <Table dataSource={data} columns={columns} size="large" classNames={{ cell: 'text-base' }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'table');
    const ca = part(a, 'table-cell');
    expect(ca.className).toContain('py-1'); // small
    expect(ca.className).toContain('border-r'); // bordered from the preset
    expect(ca.className).toContain('text-xs');
    const cb = part(b, 'table-cell');
    expect(cb.className).toContain('py-3'); // own size wins
    expect(cb.className).toContain('text-base');
    expect(cb.className).not.toContain('text-xs');
  });

  it('rowClassName and onRow', () => {
    const onClick = vi.fn();
    const onDoubleClick = vi.fn();
    const { container } = render(
      <Table
        dataSource={data}
        columns={columns}
        rowClassName={(r) => (r.status === 'Overdue' ? 'bg-danger/10' : '')}
        onRow={(r, i) => ({ onClick: () => onClick(r.key, i), onDoubleClick, style: { opacity: 0.9 }, 'data-id': r.key })}
      />
    );
    const rows = parts(container, 'table-row');
    expect(rows[0].className).toContain('bg-danger/10');
    expect(rows[1].className).not.toContain('bg-danger/10');
    expect(rows[0].className).toContain('cursor-pointer');
    expect(rows[2].dataset.id).toBe('3');
    expect(rows[0].style.opacity).toBe('0.9');
    fireEvent.click(rows[1]);
    expect(onClick).toHaveBeenCalledWith(2, 1);
    fireEvent.doubleClick(rows[2]);
    expect(onDoubleClick).toHaveBeenCalled();
  });

  it('column className, onCell, onHeaderCell and onHeaderRow', () => {
    const onCellClick = vi.fn();
    const cols = [
      { title: 'Item', dataIndex: 'item', className: 'font-semibold', onHeaderCell: () => ({ className: 'bg-warning', title: 'Item name' }) },
      { title: 'Qty', dataIndex: 'qty', align: 'right' },
      {
        title: 'Status',
        dataIndex: 'status',
        onCell: (r) => ({ className: r.status === 'Overdue' ? 'text-danger px-1' : undefined, style: { fontStyle: 'italic' }, onClick: () => onCellClick(r.key) }),
      },
    ];
    const { container } = render(<Table dataSource={data} columns={cols} onHeaderRow={() => ({ className: 'h-12', 'data-head': 'yes' })} />);
    const ths = parts(container, 'table-header-cell');
    expect(ths[0].className).toContain('font-semibold'); // column className on the header too
    expect(ths[0].className).toContain('bg-warning');
    expect(ths[0].getAttribute('title')).toBe('Item name');
    const headRow = part(container, 'table-header-row');
    expect(headRow.className).toContain('h-12');
    expect(headRow.dataset.head).toBe('yes');
    const rows = parts(container, 'table-row');
    const first = rows[0].querySelectorAll('td');
    expect(first[0].className).toContain('font-semibold');
    expect(first[2].className).toContain('text-danger');
    expect(first[2].className).toContain('px-1');
    expect(first[2].className).not.toMatch(/\bpx-4\b/);
    expect(first[2].style.fontStyle).toBe('italic');
    expect(rows[1].querySelectorAll('td')[2].className).not.toContain('text-danger');
    fireEvent.click(first[2]);
    expect(onCellClick).toHaveBeenCalledWith(1);
  });

  it('onCell colSpan: a span of 0 leaves the cell out', () => {
    const cols = [
      { title: 'Item', dataIndex: 'item', onCell: (r) => (r.key === 1 ? { colSpan: 2 } : {}) },
      { title: 'Qty', dataIndex: 'qty', onCell: (r) => (r.key === 1 ? { colSpan: 0 } : {}) },
    ];
    const { container } = render(<Table dataSource={data} columns={cols} />);
    const rows = parts(container, 'table-row');
    expect(rows[0].querySelectorAll('td')).toHaveLength(1);
    expect(rows[0].querySelector('td').colSpan).toBe(2);
    expect(rows[1].querySelectorAll('td')).toHaveLength(2);
  });

  it('expanded rows and virtual rows keep their parts', () => {
    const { container } = render(
      <Table
        dataSource={data}
        columns={columns}
        expandable={{ expandedRowRender: (r) => r.item, defaultExpandAllRows: true }}
        classNames={{ 'expanded-cell': 'bg-info/10' }}
      />
    );
    expect(parts(container, 'table-expanded-row')).toHaveLength(3);
    expect(part(container, 'table-expanded-cell').className).toContain('bg-info/10');
    expect(parts(container, 'table-expand').length).toBe(4);

    const many = Array.from({ length: 200 }, (_, i) => ({ key: i, item: `Item ${i}`, qty: i, status: 'Open' }));
    const { container: v } = render(<Table dataSource={many} columns={columns} pagination={false} virtual scroll={{ y: 300 }} classNames={{ row: 'h-10' }} />);
    const vrows = parts(v, 'table-row');
    expect(vrows.length).toBeGreaterThan(0);
    expect(vrows.length).toBeLessThan(200);
    expect(vrows[0].className).toContain('h-10');
  });
});
