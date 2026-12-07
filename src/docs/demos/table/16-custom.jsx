/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian tabel (root, thead, header-cell, row, cell, footer, pagination, ...) tanpa menyalin komponennya; class Anda menang atas class bawaan untuk properti yang sama. Di sini judul kolom berlatar biru, rowClassName menyorot tagihan yang lewat jatuh tempo, onCell milik kolom Status mewarnai selnya sendiri, dan onRow membuat baris bisa diklik untuk melihat rinciannya. Setiap bagian bertanda data-slot (table, table-row, table-cell, ...) sehingga bisa juga diatur dari CSS sendiri.
 * description.en: classNames and styles style the table's parts (root, thead, header-cell, row, cell, footer, pagination, ...) without copying the component; your classes win over the built-in ones for the same property. Here the header is blue, rowClassName marks overdue invoices, the Status column's onCell colors its own cell, and onRow makes a row clickable to show its details. Every part carries data-slot (table, table-row, table-cell, ...) so your own CSS can reach it too.
 * control: size = large | middle* | small
 */
import { useState } from 'react';
import { Table } from '@/components';
import { formatDate, formatRupiah } from './_data.js';

const invoices = [
  { key: 1, number: 'INV-2026-0101', vendor: 'PT Alfa Jaya', item: 'Office chairs', due: '2026-11-20', amount: 18500000, status: 'Overdue' },
  { key: 2, number: 'INV-2026-0102', vendor: 'CV Beta Mandiri', item: 'Printer toner', due: '2026-12-15', amount: 4200000, status: 'Open' },
  { key: 3, number: 'INV-2026-0103', vendor: 'PT Delta Supply', item: 'Safety helmets', due: '2026-12-01', amount: 7650000, status: 'Paid' },
  { key: 4, number: 'INV-2026-0104', vendor: 'PT Bravo Teknik', item: 'Work gloves', due: '2026-11-28', amount: 2300000, status: 'Overdue' },
  { key: 5, number: 'INV-2026-0105', vendor: 'CV Echo Bersama', item: 'Office paper A4', due: '2026-12-22', amount: 3100000, status: 'Open' },
  { key: 6, number: 'INV-2026-0106', vendor: 'PT Kilo Indah', item: 'Cable trays', due: '2026-12-30', amount: 12900000, status: 'Open' },
];

/** Status cell: light tint plus the word itself, so the meaning does not rest on color alone. */
const STATUS_CELL = {
  Overdue: 'bg-danger/10 font-semibold text-danger-strong dark:text-danger-light',
  Paid: 'bg-success/10 text-success-strong dark:text-success-light',
};

const columns = [
  { title: 'Invoice', dataIndex: 'number', className: 'font-medium whitespace-nowrap' },
  { title: 'Vendor', dataIndex: 'vendor' },
  { title: 'Item', dataIndex: 'item' },
  { title: 'Due date', dataIndex: 'due', render: formatDate },
  { title: 'Amount', dataIndex: 'amount', align: 'right', render: formatRupiah, className: 'tabular-nums' },
  { title: 'Status', dataIndex: 'status', onCell: (r) => ({ className: STATUS_CELL[r.status] }) },
];

export default function Demo({ size = 'middle' }) {
  const [picked, setPicked] = useState(null);
  return (
    <Table
      dataSource={invoices}
      columns={columns}
      size={size}
      pagination={{ pageSize: 5 }}
      scroll={{ x: 760 }}
      className="rounded-lg"
      classNames={{
        thead: 'bg-primary dark:bg-primary',
        'header-cell': 'text-white dark:text-white',
        footer: 'bg-surface text-ink/70 dark:bg-surface-dark dark:text-ink-dark/70',
      }}
      rowClassName={(r) => (r.status === 'Overdue' ? 'bg-danger/[0.04] dark:bg-danger/[0.06]' : '')}
      onRow={(r) => ({ onClick: () => setPicked(r) })}
      footer={() => (picked ? `${picked.number}: ${picked.item}, ${formatRupiah(picked.amount)}, ${picked.vendor}` : 'Click a row to see its details')}
      aria-label="Vendor invoices, overdue rows highlighted"
    />
  );
}
