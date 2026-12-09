// Strict TypeScript use of <eui-table>: typed props, column functions and event details.
import { EuiTable } from '@klaveriuzent/essential-ui-wc';
import type { TableChangeDetail, TableColumn, TableRowClickDetail, TableSelectionDetail } from '@klaveriuzent/essential-ui-wc/table.js';
import '@klaveriuzent/essential-ui-wc/table.js';

interface Order {
  key: string;
  no: string;
  vendor: string;
  amount: number;
}

const orders: Order[] = [
  { key: 'po1', no: 'PO-001', vendor: 'PT Alfa Jaya', amount: 3000 },
  { key: 'po2', no: 'PO-002', vendor: 'CV Beta Mandiri', amount: 1000 },
];

const columns: TableColumn[] = [
  { title: 'Number', dataIndex: 'no', sorter: true, defaultSortOrder: 'ascend' },
  { title: 'Vendor', dataIndex: 'vendor', filters: [{ text: 'PT Alfa Jaya', value: 'PT Alfa Jaya' }], onFilter: (v, r: Order) => r.vendor === v },
  {
    title: 'Amount',
    dataIndex: 'amount',
    align: 'right',
    fixed: 'right',
    sorter: (a: Order, b: Order) => a.amount - b.amount,
    render: (v: number) => `Rp ${v.toLocaleString('id-ID')}`,
    onCell: (r: Order) => (r.amount > 2000 ? { className: 'text-danger' } : undefined),
  },
];

const table = document.querySelector('eui-table');
if (table) {
  const isTable: EuiTable = table;
  void isTable;
  table.columns = columns;
  table.dataSource = orders;
  table.rowKey = (r: Order) => r.no;
  table.size = 'middle';
  table.variant = 'clean';
  table.bordered = true;
  table.striped = true;
  table.loading = false;
  table.scrollConfig = { x: 900, y: 400 };
  table.pagination = { pageSize: 20, variant: 'pills', showTotal: (total, [from, to]) => `${from}-${to} of ${total}` };
  table.rowSelection = { type: 'checkbox', getCheckboxProps: (r: Order) => ({ disabled: r.amount === 0 }) };
  table.rowClassName = (r: Order) => (r.amount > 2000 ? 'bg-warning/15' : '');
  table.onRow = () => ({ className: 'cursor-pointer' });
  table.footer = (rows) => `${rows.length} rows`;
  table.locale = { emptyText: 'No orders' };
  table.classNames = { row: 'text-sm' };
  const keys: (string | number)[] = table.selectedRowKeys;
  void keys;

  table.addEventListener('change', (e) => {
    const { pagination, filters, sorter } = (e as CustomEvent<TableChangeDetail>).detail;
    const page: number = pagination.current;
    const vendors: unknown[] | undefined = filters.vendor;
    const order: 'ascend' | 'descend' | undefined = sorter.order;
    void page;
    void vendors;
    void order;
  });
  table.addEventListener('selection-change', (e) => {
    const { selectedRowKeys, selectedRows } = (e as CustomEvent<TableSelectionDetail>).detail;
    void selectedRowKeys;
    void (selectedRows as Order[]);
  });
  table.addEventListener('row-click', (e) => {
    const { record, index } = (e as CustomEvent<TableRowClickDetail>).detail;
    void (record as Order);
    void index;
  });
}

const pagination = document.createElement('eui-table');
pagination.pagination = false;
document.body.append(pagination);
