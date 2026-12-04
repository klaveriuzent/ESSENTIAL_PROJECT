/**
 * title: Menyorot baris
 * title.en: Highlighting rows
 * description: rowClassName memberi kelas pada satu baris, sebagai string atau fungsi (record, index). Di sini PO yang ditolak diberi latar merah muda dan PO mendesak latar kuning, dengan label teks di kolom Status supaya artinya tidak hanya lewat warna. Latar baris ikut tampil di kolom fixed saat tabel digeser ke samping, dan tetap terlihat di bawah warna belang, hover, dan baris terpilih. Pakai warna tipis (misalnya bg-warning/[0.07]) agar teks tetap terbaca di mode terang dan gelap.
 * description.en: rowClassName gives a row its classes, as a string or a function (record, index). Here rejected POs get a pink background and urgent POs a yellow one, with a text label in the Status column so the meaning does not rely on color alone. The row background also shows on fixed columns while the table scrolls sideways, and stays visible under the stripe, hover and selected tints. Use light tints (for example bg-warning/[0.07]) so the text stays readable in light and dark mode.
 * control: striped = boolean
 * control: size = large | middle* | small
 */
import { useState } from 'react';
import { Table, Tag } from '@/components';
import { formatDate, formatRupiah, orders } from './_data.js';

const STATUS_COLORS = { Approved: 'success', Pending: 'warning', Rejected: 'error', Draft: 'default' };

/** Rejected first, then urgent: one tint per row. */
const rowTint = (r) => (r.status === 'Rejected' ? 'bg-danger/[0.06] dark:bg-danger/10' : r.urgent ? 'bg-warning/[0.07] dark:bg-warning/[0.08]' : '');

const columns = [
  { title: 'PO Number', dataIndex: 'poNumber', fixed: 'left', width: 140 },
  { title: 'Vendor', dataIndex: 'vendor', width: 180 },
  { title: 'Item', dataIndex: 'item', width: 170 },
  { title: 'Qty', dataIndex: 'qty', align: 'right', width: 80 },
  { title: 'Date', dataIndex: 'date', render: formatDate, width: 130 },
  { title: 'Amount', dataIndex: 'amount', align: 'right', render: formatRupiah, width: 160 },
  {
    title: 'Status',
    dataIndex: 'status',
    fixed: 'right',
    width: 170,
    render: (s, r) => (
      <span className="inline-flex flex-wrap items-center gap-1">
        <Tag variant="dot" color={STATUS_COLORS[s]}>
          {s}
        </Tag>
        {r.urgent && <Tag>Urgent</Tag>}
      </span>
    ),
  },
];

export default function Demo({ striped = false, size = 'middle' }) {
  const [selected, setSelected] = useState([4]);
  return (
    <Table
      dataSource={orders}
      columns={columns}
      rowClassName={rowTint}
      rowSelection={{ selectedRowKeys: selected, onChange: setSelected }}
      striped={striped}
      size={size}
      pagination={{ pageSize: 8 }}
      scroll={{ x: 900 }}
      aria-label="Purchase orders, rejected and urgent rows highlighted"
    />
  );
}
