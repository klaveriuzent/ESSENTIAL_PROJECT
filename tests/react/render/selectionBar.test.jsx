// SelectionBar on its own and as the bulk actions of a Table (rowSelection.actions).
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import SelectionBar from '@/components/SelectionBar/SelectionBar.tsx';
import Table from '@/components/Table/Table.tsx';

describe('SelectionBar', () => {
  it('hidden at 0; count, select all, clear, Esc', () => {
    const onClear = vi.fn();
    const onSelectAll = vi.fn();
    const { container, rerender } = render(<SelectionBar count={0} total={10} onClear={onClear} onSelectAll={onSelectAll} />);
    expect(container.querySelector('[data-slot="selection-bar"]').getAttribute('aria-hidden')).toBe('true');
    rerender(<SelectionBar count={3} total={10} onClear={onClear} onSelectAll={onSelectAll} />);
    const bar = screen.getByRole('toolbar');
    expect(within(bar).getByText('3 of 10 selected')).toBeTruthy();
    fireEvent.click(within(bar).getByRole('button', { name: 'Select all 10' }));
    expect(onSelectAll).toHaveBeenCalled();
    fireEvent.click(within(bar).getByRole('button', { name: 'Clear' }));
    fireEvent.keyDown(bar, { key: 'Escape' });
    expect(onClear).toHaveBeenCalledTimes(2);
    rerender(<SelectionBar count={10} total={10} onSelectAll={onSelectAll} />);
    expect(screen.queryByRole('button', { name: 'Select all 10' })).toBeNull();
  });

  it('an async action spins until it settles', async () => {
    let finish;
    const onClick = vi.fn(() => new Promise((r) => (finish = r)));
    render(<SelectionBar count={1} actions={[{ key: 'a', label: 'Approve', onClick }]} />);
    const btn = screen.getByRole('button', { name: /Approve/ });
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalled();
    expect(btn.getAttribute('aria-busy') === 'true' || btn.querySelector('svg, [role=status]')).toBeTruthy();
    await act(async () => finish());
  });

  it('placement bottom renders into <body> as a popup', () => {
    render(<SelectionBar count={2} placement="bottom" />);
    const bar = screen.getByRole('toolbar');
    expect(bar.closest('[data-popup]')).toBeTruthy();
    expect(bar.className).toContain('fixed');
  });
});

describe('Table rowSelection.actions', () => {
  const data = Array.from({ length: 12 }, (_, i) => ({ key: i + 1, name: `Row ${i + 1}`, off: i === 0 }));
  const columns = [{ title: 'Name', dataIndex: 'name' }];

  it('shows the bar while rows are selected and passes keys and rows to actions', () => {
    const onApprove = vi.fn();
    const onChange = vi.fn();
    const { container } = render(
      <Table
        dataSource={data}
        columns={columns}
        pagination={{ pageSize: 5 }}
        rowSelection={{
          defaultSelectedRowKeys: [3],
          onChange,
          getCheckboxProps: (r) => ({ disabled: r.off }),
          actions: [{ key: 'ok', label: 'Approve', onClick: onApprove }],
          barExtra: (rows) => <span>{rows.length} rows</span>,
        }}
      />
    );
    const bar = screen.getByRole('toolbar');
    expect(bar.getAttribute('data-slot')).toBe('selection-bar');
    expect(container.querySelector('[data-slot="table"]').contains(bar)).toBe(true);
    expect(within(bar).getByText('1 rows')).toBeTruthy();
    fireEvent.click(within(bar).getByRole('button', { name: 'Approve' }));
    expect(onApprove).toHaveBeenCalledWith([3], [data[2]]);
    fireEvent.click(within(bar).getByRole('button', { name: 'Select all 12' }));
    const keys = onChange.mock.calls.at(-1)[0];
    expect(keys).toHaveLength(11);
    expect(keys).not.toContain(1);
    fireEvent.click(within(screen.getByRole('toolbar')).getByRole('button', { name: 'Clear' }));
    expect(onChange.mock.calls.at(-1)[0]).toEqual([]);
  });
});
