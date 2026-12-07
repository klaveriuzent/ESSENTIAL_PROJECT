// <eui-table>: columns / data from JSON attributes and properties, sorting, filters (popup in <body>),
// selection, pagination, events, parts, slots and presets.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { configure } from '@klaveriuzent/essential-ui-wc';
import '@klaveriuzent/essential-ui-wc/table.js';
import '@klaveriuzent/essential-ui-wc/config-provider.js';

const settle = async (el) => {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0)); // mutation observers
  await el.updateComplete;
};

async function mount(html) {
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  document.body.append(wrap);
  const el = wrap.firstElementChild;
  await settle(el);
  return el;
}

const ORDERS = [
  { key: 'po1', no: 'PO-001', vendor: 'PT Alfa Jaya', item: 'Office chairs', amount: 3000 },
  { key: 'po2', no: 'PO-002', vendor: 'CV Beta Mandiri', item: 'Printer toner', amount: 1000 },
  { key: 'po3', no: 'PO-003', vendor: 'PT Alfa Jaya', item: 'Paper', amount: 2000 },
];
const COLUMNS = [
  { title: 'Number', dataIndex: 'no' },
  { title: 'Vendor', dataIndex: 'vendor', filters: [{ text: 'PT Alfa Jaya', value: 'PT Alfa Jaya' }, { text: 'CV Beta Mandiri', value: 'CV Beta Mandiri' }] },
  { title: 'Amount', dataIndex: 'amount', align: 'right', sorter: true },
];
const json = (v) => JSON.stringify(v).replace(/'/g, '&#39;');
const tableHtml = (attrs = '') => `<eui-table columns='${json(COLUMNS)}' data-source='${json(ORDERS)}' ${attrs}></eui-table>`;
const column = (el, i = 0) => [...el.querySelectorAll('tbody tr')].map((tr) => tr.querySelectorAll('td')[i]?.textContent);

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<eui-table>', () => {
  it('renders header and rows from JSON attributes, with the parts and look of React', async () => {
    const el = await mount(tableHtml('pagination="false"'));
    expect(el.querySelector('[data-slot="table"]').className).toContain('isolate');
    expect([...el.querySelectorAll('th')].map((th) => th.textContent)).toEqual(['Number', 'Vendor', 'Amount']);
    expect(column(el)).toEqual(['PO-001', 'PO-002', 'PO-003']);
    for (const s of ['container', 'scroll', 'table', 'thead', 'header-row', 'header-cell', 'tbody', 'row', 'cell', 'sorter', 'filter']) {
      expect(el.querySelector(`[data-slot="table-${s}"]`), s).not.toBeNull();
    }
    expect(el.querySelector('[data-slot="table-cell"]').className).toContain('px-4 py-3');
    expect(el.querySelectorAll('tbody td')[2].className).toContain('text-right');
    expect(el.querySelector('thead').className).toContain('sticky top-0');
    expect(el.querySelector('nav')).toBeNull();
  });

  it('mirrors the host class onto the root part; size, bordered, striped, variant', async () => {
    const el = await mount(tableHtml('class="mt-4" size="small" bordered striped variant="clean"'));
    expect(el.querySelector('[data-slot="table"]').className).toContain('mt-4');
    expect(el.querySelector('[data-slot="table-cell"]').className).toContain('px-2 py-1');
    expect(el.querySelector('[data-slot="table-cell"]').className).toContain('border-r');
    expect(el.querySelector('[data-slot="table-container"]').className).toContain('border border-line');
    expect(el.querySelector('thead').className).toContain('bg-surface');
    const rows = el.querySelectorAll('tbody tr');
    expect(rows[1].className).toContain('[--row-ov:rgb(0_0_0/0.025)]');
    expect(rows[0].className).toContain('[--row-ov:transparent]');
  });

  it('properties win over attributes; column.render and rowKey as functions', async () => {
    const el = await mount(tableHtml('pagination="false"'));
    el.columns = [
      { title: 'Item', dataIndex: 'item' },
      {
        title: 'Amount',
        dataIndex: 'amount',
        render: (v) => {
          const b = document.createElement('b');
          b.textContent = `Rp ${v}`;
          return b;
        },
      },
    ];
    el.dataSource = [ORDERS[0]];
    el.rowKey = (r) => r.no;
    await settle(el);
    expect(column(el)).toEqual(['Office chairs']);
    expect(el.querySelector('tbody td b').textContent).toBe('Rp 3000');
  });

  it('sorts on header click with aria-sort, cycles ascend / descend / none and fires change', async () => {
    const el = await mount(tableHtml('pagination="false"'));
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    const sorter = () => el.querySelector('[data-slot="table-sorter"]');
    sorter().focus();
    sorter().click();
    await settle(el);
    expect(column(el, 2)).toEqual(['1000', '2000', '3000']);
    expect(el.querySelectorAll('th')[2].getAttribute('aria-sort')).toBe('ascending');
    expect(onChange.mock.calls[0][0].detail.sorter).toMatchObject({ columnKey: 'amount', field: 'amount', order: 'ascend' });
    expect(onChange.mock.calls[0][0].detail.pagination).toEqual({ current: 1, pageSize: 10 });
    expect(document.activeElement).toBe(sorter()); // focus stays on the rebuilt button
    sorter().click();
    await settle(el);
    expect(column(el, 2)).toEqual(['3000', '2000', '1000']);
    expect(el.querySelectorAll('th')[2].getAttribute('aria-sort')).toBe('descending');
    sorter().click();
    await settle(el);
    expect(column(el, 2)).toEqual(['3000', '1000', '2000']);
    expect(el.querySelectorAll('th')[2].hasAttribute('aria-sort')).toBe(false);
    expect(onChange.mock.calls[2][0].detail.sorter).toEqual({});
  });

  it('defaultSortOrder and a compare function as sorter', async () => {
    const el = document.createElement('eui-table');
    el.columns = [{ title: 'Item', dataIndex: 'item', sorter: (a, b) => a.item.length - b.item.length, defaultSortOrder: 'descend' }];
    el.dataSource = ORDERS;
    document.body.append(el);
    await settle(el);
    expect(column(el)).toEqual(['Office chairs', 'Printer toner', 'Paper']);
  });

  it('filter popup: in <body> with data-popup, keyboard, OK filters and fires change, Esc and outside click close it', async () => {
    const el = await mount(tableHtml());
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    const button = () => el.querySelector('[data-slot="table-filter"]');
    expect(button().getAttribute('aria-label')).toBe('Filter');
    button().click();
    await settle(el);
    const panel = document.body.querySelector(':scope > [data-popup]');
    expect(panel).not.toBeNull();
    expect(button().getAttribute('aria-expanded')).toBe('true');
    expect(panel.style.position).toBe('fixed');
    const boxes = panel.querySelectorAll('input[type=checkbox]');
    expect(boxes).toHaveLength(2);
    boxes[1].click(); // CV Beta Mandiri
    [...panel.querySelectorAll('button')].find((b) => b.textContent === 'OK').click();
    await settle(el);
    expect(document.body.querySelector('[data-popup]')).toBeNull();
    expect(column(el)).toEqual(['PO-002']);
    expect(onChange.mock.calls[0][0].detail.filters).toEqual({ vendor: ['CV Beta Mandiri'] });
    expect(button().className).toContain('text-primary');

    // Esc closes and gives the focus back
    button().click();
    await settle(el);
    expect(document.body.querySelector('[data-popup]')).not.toBeNull();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settle(el);
    expect(document.body.querySelector('[data-popup]')).toBeNull();
    expect(document.activeElement).toBe(button());

    // outside click closes
    button().click();
    await settle(el);
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    expect(document.body.querySelector('[data-popup]')).toBeNull();

    // removed with the element
    button().click();
    await settle(el);
    el.remove();
    expect(document.body.querySelector('[data-popup]')).toBeNull();
  });

  it('onFilter as a function and Reset in the popup', async () => {
    const el = document.createElement('eui-table');
    el.columns = [{ title: 'Amount', dataIndex: 'amount', filters: [{ text: 'Large', value: 'large' }], onFilter: (v, r) => (v === 'large' ? r.amount >= 2000 : true) }];
    el.dataSource = ORDERS;
    el.pagination = false;
    document.body.append(el);
    await settle(el);
    el.querySelector('[data-slot="table-filter"]').click();
    let panel = document.querySelector('[data-popup]');
    panel.querySelector('input').click();
    [...panel.querySelectorAll('button')].find((b) => b.textContent === 'OK').click();
    await settle(el);
    expect(column(el)).toEqual(['3000', '2000']);
    el.querySelector('[data-slot="table-filter"]').click();
    panel = document.querySelector('[data-popup]');
    const [reset, ok] = panel.querySelectorAll('div > button');
    expect(reset.disabled).toBe(false);
    reset.click();
    expect(reset.disabled).toBe(true);
    ok.click();
    await settle(el);
    expect(column(el)).toHaveLength(3);
  });

  it('row selection: checkboxes, select all with indeterminate, aria-selected, selection-change detail', async () => {
    const el = await mount(tableHtml(`row-selection='{}' pagination="false"`));
    const onSel = vi.fn();
    el.addEventListener('selection-change', onSel);
    const head = el.querySelector('thead input[type=checkbox]');
    expect(head.getAttribute('aria-label')).toBe('Select all rows on this page');
    expect(el.querySelector('thead th').getAttribute('data-slot')).toBe('table-selection');
    el.querySelectorAll('tbody input[type=checkbox]')[1].click();
    await settle(el);
    expect(onSel.mock.calls[0][0].detail).toEqual({ selectedRowKeys: ['po2'], selectedRows: [ORDERS[1]] });
    const rows = el.querySelectorAll('tbody tr');
    expect(rows[1].getAttribute('aria-selected')).toBe('true');
    expect(rows[0].getAttribute('aria-selected')).toBe('false');
    expect(rows[1].className).toContain('color-mix');
    expect(el.querySelector('thead input').indeterminate).toBe(true);
    el.querySelector('thead input').click();
    await settle(el);
    expect(onSel.mock.calls[1][0].detail.selectedRowKeys).toEqual(['po2', 'po1', 'po3']);
    expect(el.querySelector('thead input').checked).toBe(true);
    expect(el.selectedRowKeys).toEqual(['po2', 'po1', 'po3']);
  });

  it('radio selection, getCheckboxProps and a controlled selectedRowKeys', async () => {
    const el = document.createElement('eui-table');
    el.columns = COLUMNS;
    el.dataSource = ORDERS;
    el.rowSelection = { type: 'radio', selectedRowKeys: ['po1'], getCheckboxProps: (r) => ({ disabled: r.key === 'po3' }) };
    document.body.append(el);
    await settle(el);
    expect(el.querySelector('thead input')).toBeNull();
    const radios = el.querySelectorAll('tbody input[type=radio]');
    expect(radios[0].checked).toBe(true);
    expect(radios[2].disabled).toBe(true);
    const onSel = vi.fn();
    el.addEventListener('selection-change', onSel);
    radios[1].click();
    await settle(el);
    expect(onSel.mock.calls[0][0].detail.selectedRowKeys).toEqual(['po2']);
    // controlled: the app has not changed selectedRowKeys yet
    expect(el.querySelectorAll('tbody input[type=radio]')[0].checked).toBe(true);
  });

  it('row-click event with record and index; the selection box does not fire it', async () => {
    const el = await mount(tableHtml(`row-selection='{}'`));
    const onRow = vi.fn();
    el.addEventListener('row-click', onRow);
    el.querySelectorAll('tbody tr')[2].querySelectorAll('td')[1].click();
    expect(onRow).toHaveBeenCalledTimes(1);
    expect(onRow.mock.calls[0][0].detail).toMatchObject({ record: ORDERS[2], index: 2 });
    el.querySelector('tbody input').click();
    expect(onRow).toHaveBeenCalledTimes(1);
  });

  it('pagination: pages, aria-current, prev / next disabled, change event, JSON config', async () => {
    const many = Array.from({ length: 23 }, (_, i) => ({ key: `k${i}`, no: `PO-${i + 1}` }));
    const el = await mount(`<eui-table columns='[{"title":"No","dataIndex":"no"}]' data-source='${json(many)}' pagination='{"pageSize":10,"variant":"pills"}'></eui-table>`);
    const nav = el.querySelector('nav[data-slot="pagination"]');
    expect(nav.getAttribute('aria-label')).toBe('Pagination');
    expect(nav.className).toContain('py-3');
    expect(column(el)).toHaveLength(10);
    const current = nav.querySelector('[aria-current="page"]');
    expect(current.textContent).toBe('1');
    expect(current.className).toContain('bg-primary');
    expect(nav.querySelector('[data-slot="pagination-prev"]').disabled).toBe(true);
    expect(nav.querySelector('[data-slot="pagination-prev"]').getAttribute('aria-label')).toBe('Previous page');
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    [...nav.querySelectorAll('[data-slot="pagination-item"]')].find((b) => b.textContent === '3').click();
    await settle(el);
    expect(column(el)).toEqual(['PO-21', 'PO-22', 'PO-23']);
    expect(onChange.mock.calls[0][0].detail.pagination).toEqual({ current: 3, pageSize: 10 });
    expect(el.querySelector('[data-slot="pagination-next"]').disabled).toBe(true);
    el.querySelector('[data-slot="pagination-prev"]').click();
    await settle(el);
    expect(column(el)[0]).toBe('PO-11');
  });

  it('pagination showTotal (function) and hideOnSinglePage', async () => {
    const el = document.createElement('eui-table');
    el.columns = COLUMNS;
    el.dataSource = ORDERS;
    el.pagination = { showTotal: (total, [from, to]) => `${from}-${to} of ${total}` };
    document.body.append(el);
    await settle(el);
    expect(el.querySelector('[data-slot="pagination-total"]').textContent).toBe('1-3 of 3');
    el.pagination = { hideOnSinglePage: true };
    await settle(el);
    expect(el.querySelector('nav')).toBeNull();
  });

  it('empty state with the Table texts, locale prop and configure() locale', async () => {
    const el = await mount(`<eui-table columns='${json(COLUMNS)}'></eui-table>`);
    expect(el.querySelector('[data-slot="table-empty"]').textContent).toBe('No data');
    expect(el.querySelector('[data-slot="table-empty"]').getAttribute('colspan')).toBe('3');
    el.locale = { emptyText: 'Nothing yet' };
    await settle(el);
    expect(el.querySelector('[data-slot="table-empty"]').textContent).toBe('Nothing yet');
    configure({ locale: { Table: { emptyText: 'Belum ada data' } } });
    const other = await mount(`<eui-table columns='${json(COLUMNS)}'></eui-table>`);
    expect(other.querySelector('[data-slot="table-empty"]').textContent).toBe('Belum ada data');
    configure({ locale: { Table: { emptyText: 'No data' } } });
  });

  it('loading overlay with a status role', async () => {
    const el = await mount(tableHtml('loading'));
    const overlay = el.querySelector('[data-slot="table-loading"]');
    expect(overlay.className).toContain('absolute inset-0');
    expect(overlay.querySelector('[role="status"]').getAttribute('aria-label')).toBe('Loading');
    el.loading = false;
    await settle(el);
    expect(el.querySelector('[data-slot="table-loading"]')).toBeNull();
  });

  it('title / footer slots and attributes; framework-style insertBefore with a slotted anchor', async () => {
    const el = await mount(tableHtml('title="Orders" footer="3 orders"'));
    expect(el.hasAttribute('title')).toBe(false);
    expect(el.querySelector('[data-slot="table-title"]').textContent).toBe('Orders');
    expect(el.querySelector('[data-slot="table-footer"]').textContent).toBe('3 orders');
    const el2 = await mount(`<eui-table columns='${json(COLUMNS)}'><span slot="title">Open orders<!--a--></span></eui-table>`);
    const title = el2.querySelector('[data-slot="table-title"]');
    expect(title.textContent).toBe('Open orders');
    const anchor = title.firstElementChild;
    const extra = document.createElement('em');
    extra.setAttribute('slot', 'title');
    extra.textContent = '!';
    el2.insertBefore(extra, anchor);
    await settle(el2);
    expect(title.firstElementChild).toBe(extra);
    el2.footer = (rows) => `${rows.length} rows`;
    await settle(el2);
    expect(el2.querySelector('[data-slot="table-footer"]').textContent).toBe('0 rows');
  });

  it('classNames / styles per part, column.className, rowClassName and onCell', async () => {
    const el = document.createElement('eui-table');
    el.setAttribute('class-names', '{"row":"rr","cell":"cc","header-cell":"hh"}');
    el.styles = { cell: { color: 'red' } };
    el.columns = [{ title: 'No', dataIndex: 'no', className: 'font-mono' }, { title: 'Item', dataIndex: 'item', onCell: (r) => (r.key === 'po1' ? { className: 'text-danger' } : undefined) }];
    el.dataSource = ORDERS;
    el.rowClassName = (r) => (r.amount > 2000 ? 'bg-warning/15' : '');
    document.body.append(el);
    await settle(el);
    const tr = el.querySelector('tbody tr');
    expect(tr.className).toContain('rr');
    expect(tr.className).toContain('bg-warning/15');
    const td = tr.querySelector('td');
    expect(td.className).toContain('cc');
    expect(td.className).toContain('font-mono');
    expect(td.style.color).toBe('red');
    expect(tr.querySelectorAll('td')[1].className).toContain('text-danger');
    expect(el.querySelector('th').className).toContain('hh');
  });

  it('fixed columns are sticky; scroll.y caps the height; aria-label goes to the table', async () => {
    const el = document.createElement('eui-table');
    el.setAttribute('aria-label', 'Purchase orders');
    el.columns = [{ title: 'No', dataIndex: 'no', fixed: 'left' }, { title: 'Item', dataIndex: 'item' }, { title: 'Amount', dataIndex: 'amount', fixed: 'right' }];
    el.dataSource = ORDERS;
    el.scrollConfig = { x: 900, y: 300 };
    document.body.append(el);
    await settle(el);
    const cells = el.querySelector('tbody tr').querySelectorAll('td');
    expect(cells[0].className).toContain('sticky');
    expect(cells[0].style.left).toBe('0px');
    expect(cells[2].style.right).toBe('0px');
    expect(cells[1].className).toContain('bg-[color:var(--row-ov)]');
    expect(el.querySelector('[data-slot="table-scroll"]').style.maxHeight).toBe('300px');
    expect(el.querySelector('table').style.minWidth).toBe('900px');
    expect(el.querySelector('table').getAttribute('aria-label')).toBe('Purchase orders');
  });

  it('presets from configure() and <eui-config-provider>', async () => {
    configure({ components: { Table: { size: 'middle' } } });
    const a = await mount(tableHtml());
    expect(a.querySelector('[data-slot="table-cell"]').className).toContain('px-3 py-2');
    configure({ components: { Table: { size: 'large' } } });
    const wrap = document.createElement('div');
    wrap.innerHTML = `<eui-config-provider components='{"Table":{"bordered":true}}'>${tableHtml()}</eui-config-provider>`;
    document.body.append(wrap);
    const inner = wrap.querySelector('eui-table');
    await settle(inner);
    expect(inner.querySelector('[data-slot="table-container"]').className).toContain('border border-line');
  });
});
