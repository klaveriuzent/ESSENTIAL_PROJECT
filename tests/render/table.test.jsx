import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Table from '@/components/Table/Table.jsx';
import LineItems from '@/components/LineItems/LineItems.jsx';

const ORDERS = [
  { key: 'po1', no: 'PO-001', vendor: 'PT Alfa Komputer', amount: 3000 },
  { key: 'po2', no: 'PO-002', vendor: 'CV Juliet Sentosa', amount: 1000 },
  { key: 'po3', no: 'PO-003', vendor: 'UD Delta Jaya', amount: 2000 },
];
const COLUMNS = [
  { title: 'Nomor', dataIndex: 'no' },
  { title: 'Vendor', dataIndex: 'vendor' },
  { title: 'Nilai', dataIndex: 'amount', sorter: (a, b) => a.amount - b.amount },
];

/** Text of the first data cell of every body row (rows with a data cell only). */
const firstColumn = (col = 0) =>
  within(screen.getAllByRole('rowgroup')[1])
    .getAllByRole('row')
    .map((r) => within(r).getAllByRole('cell')[col]?.textContent);

describe('Table', () => {
  it('renders the header and one row per record', () => {
    render(<Table columns={COLUMNS} dataSource={ORDERS} pagination={false} />);
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Nomor', 'Vendor', 'Nilai']);
    expect(firstColumn()).toEqual(['PO-001', 'PO-002', 'PO-003']);
  });

  it('shows the empty text without data', () => {
    render(<Table columns={COLUMNS} dataSource={[]} locale={{ emptyText: 'Belum ada PO' }} />);
    expect(screen.getByText('Belum ada PO')).toBeInTheDocument();
  });

  it('sorter header cycles ascend -> descend -> off, with aria-sort and onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Table columns={COLUMNS} dataSource={ORDERS} pagination={false} onChange={onChange} />);
    const button = screen.getByRole('button', { name: 'Nilai' });
    const header = button.closest('th');

    await user.click(button);
    expect(header).toHaveAttribute('aria-sort', 'ascending');
    expect(firstColumn()).toEqual(['PO-002', 'PO-003', 'PO-001']);
    expect(onChange.mock.calls.at(-1)[2]).toMatchObject({ order: 'ascend', field: 'amount' });

    await user.click(button);
    expect(header).toHaveAttribute('aria-sort', 'descending');
    expect(firstColumn()).toEqual(['PO-001', 'PO-003', 'PO-002']);

    await user.click(button);
    expect(header).not.toHaveAttribute('aria-sort');
    expect(firstColumn()).toEqual(['PO-001', 'PO-002', 'PO-003']);
  });

  it('row checkboxes select rows; the header box selects all on the page', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Table columns={COLUMNS} dataSource={ORDERS} pagination={false} rowSelection={{ onChange }} />);
    const rowBoxes = screen.getAllByRole('checkbox', { name: 'Select row' });
    const all = screen.getByRole('checkbox', { name: 'Select all rows on this page' });

    await user.click(rowBoxes[1]);
    expect(onChange).toHaveBeenLastCalledWith(['po2'], [ORDERS[1]]);
    expect(rowBoxes[1].closest('tr')).toHaveAttribute('aria-selected', 'true');
    expect(all.indeterminate).toBe(true);

    await user.click(all);
    expect(onChange).toHaveBeenLastCalledWith(['po2', 'po1', 'po3'], ORDERS);
    expect(all).toBeChecked();

    await user.click(all);
    expect(onChange).toHaveBeenLastCalledWith([], []);
  });

  it('getCheckboxProps disables a row; select-all skips it', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Table
        columns={COLUMNS}
        dataSource={ORDERS}
        pagination={false}
        rowSelection={{ onChange, getCheckboxProps: (r) => ({ disabled: r.key === 'po1' }) }}
      />
    );
    expect(screen.getAllByRole('checkbox', { name: 'Select row' })[0]).toBeDisabled();
    await user.click(screen.getByRole('checkbox', { name: 'Select all rows on this page' }));
    expect(onChange).toHaveBeenLastCalledWith(['po2', 'po3'], [ORDERS[1], ORDERS[2]]);
  });

  it('radio selection keeps one row', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Table columns={COLUMNS} dataSource={ORDERS} pagination={false} rowSelection={{ type: 'radio', onChange }} />);
    const radios = screen.getAllByRole('radio');
    await user.click(radios[0]);
    await user.click(radios[2]);
    expect(onChange).toHaveBeenLastCalledWith(['po3'], [ORDERS[2]]);
  });

  it('paginates: page buttons, next / previous, aria-current', async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 12 }, (_, i) => ({ key: `r${i}`, no: `PO-${String(i + 1).padStart(3, '0')}`, vendor: 'PT Alfa Komputer', amount: i }));
    render(<Table columns={COLUMNS} dataSource={many} pagination={{ pageSize: 5 }} />);
    expect(firstColumn()).toHaveLength(5);
    expect(screen.getByRole('button', { name: '1' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: '3' }));
    expect(firstColumn()).toEqual(['PO-011', 'PO-012']);
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Previous page' }));
    expect(firstColumn()[0]).toBe('PO-006');
    expect(screen.getByRole('button', { name: '2' })).toHaveAttribute('aria-current', 'page');
  });

  it('a selected row stays selected on another page', async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 6 }, (_, i) => ({ key: `r${i}`, no: `PO-${i}`, vendor: 'x', amount: i }));
    render(<Table columns={COLUMNS} dataSource={many} pagination={{ pageSize: 3 }} rowSelection={{}} />);
    await user.click(screen.getAllByRole('checkbox', { name: 'Select row' })[0]);
    await user.click(screen.getByRole('button', { name: '2' }));
    expect(screen.getAllByRole('checkbox', { name: 'Select row' }).some((c) => c.checked)).toBe(false);
    await user.click(screen.getByRole('button', { name: '1' }));
    expect(screen.getAllByRole('checkbox', { name: 'Select row' })[0]).toBeChecked();
  });

  it('filter row: typing in a text cell filters (contains, case-insensitive) and goes back to page 1', async () => {
    const user = userEvent.setup();
    const many = [...ORDERS, ...Array.from({ length: 10 }, (_, i) => ({ key: `x${i}`, no: `PO-1${i}`, vendor: 'PT November Niaga', amount: i }))];
    render(<Table columns={COLUMNS} dataSource={many} filterRow pagination={{ pageSize: 5 }} />);
    await user.click(screen.getByRole('button', { name: '2' }));
    await user.type(screen.getByRole('textbox', { name: 'Vendor' }), 'juliet');
    expect(firstColumn()).toEqual(['PO-002']);
    expect(screen.getByRole('button', { name: '1' })).toHaveAttribute('aria-current', 'page');
  });

  it('onRow click handler receives the record', async () => {
    const user = userEvent.setup();
    const clicked = vi.fn();
    render(<Table columns={COLUMNS} dataSource={ORDERS} pagination={false} onRow={(r) => ({ onClick: () => clicked(r.no) })} />);
    await user.click(screen.getByText('CV Juliet Sentosa'));
    expect(clicked).toHaveBeenCalledWith('PO-002');
  });

  it('expandable rows toggle their detail row', async () => {
    const user = userEvent.setup();
    render(
      <Table columns={COLUMNS} dataSource={ORDERS} pagination={false} expandable={{ expandedRowRender: (r) => <p>Detail {r.no}</p> }} />
    );
    expect(screen.queryByText('Detail PO-001')).toBeNull();
    await user.click(screen.getAllByRole('button', { name: 'Expand row' })[0]);
    expect(screen.getByText('Detail PO-001')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Collapse row' }));
    expect(screen.queryByText('Detail PO-001')).toBeNull();
  });
});

const money = (text) => Number(text.replace(/[^\d]/g, ''));
const totalRow = (label) => screen.getByText(label, { selector: 'td' }).closest('tr');

describe('LineItems', () => {
  const lines = [
    { key: 'a', item: 'Kertas A4', qty: 10, price: 50000 },
    { key: 'b', item: 'Tinta printer', qty: 2, price: 125000 },
  ];

  it('shows amounts per line and subtotal / tax / total', () => {
    render(<LineItems defaultValue={lines} taxRate={0.11} />);
    expect(money(within(totalRow('Subtotal')).getAllByRole('cell')[1].textContent)).toBe(750000);
    expect(money(within(totalRow('Tax 11%')).getAllByRole('cell')[1].textContent)).toBe(82500);
    expect(money(within(totalRow('Total')).getAllByRole('cell')[1].textContent)).toBe(832500);
  });

  it('add item appends a line with qty 1; remove deletes one', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<LineItems defaultValue={lines} onChange={onChange} />);
    expect(screen.getAllByRole('textbox', { name: 'Item' })).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: 'Add item' }));
    expect(screen.getAllByRole('textbox', { name: 'Item' })).toHaveLength(3);
    expect(onChange.mock.calls.at(-1)[0]).toHaveLength(3);
    expect(onChange.mock.calls.at(-1)[0][2]).toMatchObject({ qty: 1 });

    await user.click(screen.getAllByRole('button', { name: 'Remove line' })[0]);
    const rows = onChange.mock.calls.at(-1)[0];
    expect(rows.map((r) => r.item)).toEqual(['Tinta printer', undefined]);
    expect(money(within(totalRow('Total')).getAllByRole('cell')[1].textContent)).toBe(250000);
  });

  it('editing quantity updates the totals and onTotalsChange', async () => {
    const user = userEvent.setup();
    const onTotalsChange = vi.fn();
    render(<LineItems defaultValue={lines} onTotalsChange={onTotalsChange} />);
    const qty = screen.getAllByRole('spinbutton', { name: 'Qty' })[1];
    await user.clear(qty);
    await user.type(qty, '4');
    expect(money(within(totalRow('Total')).getAllByRole('cell')[1].textContent)).toBe(1000000);
    expect(onTotalsChange).toHaveBeenLastCalledWith({ subtotal: 1000000, discount: 0, tax: 0, total: 1000000 });
  });

  it('typing the item name reports it in onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<LineItems onChange={onChange} />);
    await user.type(screen.getByRole('textbox', { name: 'Item' }), 'Map');
    expect(onChange.mock.calls.at(-1)[0][0]).toMatchObject({ item: 'Map' });
  });

  it('readOnly shows text only, without inputs or the add button', () => {
    render(<LineItems value={lines} readOnly />);
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add item' })).toBeNull();
    expect(screen.getByText('Kertas A4')).toBeInTheDocument();
  });
});
