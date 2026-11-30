/**
 * title: Isi sel kustom dan scroll
 * title.en: Custom cells and scrolling
 * description: render bisa mengembalikan elemen apa saja, misalnya badge status atau tombol aksi. scroll.y membatasi tinggi tabel dengan judul tetap terlihat; pagination={false} mematikan paging. Baris bisa diklik lewat onRow.
 * description.en: render can return any element, such as a status badge or action buttons. scroll.y limits the table height while the titles stay visible; pagination={false} turns paging off. Rows become clickable through onRow.
 */
import { Pencil, Trash2 } from 'lucide-react';
import { Table } from '@/components';
import { formatRupiah, orders } from './_data.js';

const STATUS_COLORS = {
  Approved: 'bg-success/15 text-success',
  Pending: 'bg-warning/20 text-amber-700',
  Rejected: 'bg-danger/15 text-danger',
  Draft: 'bg-secondary/15 text-secondary',
};

const columns = [
  { title: 'PO Number', dataIndex: 'poNumber', width: 150 },
  { title: 'Vendor', dataIndex: 'vendor' },
  { title: 'Item', dataIndex: 'item', ellipsis: true, width: 140 },
  { title: 'Amount', dataIndex: 'amount', align: 'right', render: formatRupiah },
  {
    title: 'Status',
    dataIndex: 'status',
    align: 'center',
    width: 120,
    render: (status) => <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_COLORS[status]}`}>{status}</span>,
  },
  {
    title: 'Actions',
    key: 'actions',
    align: 'center',
    width: 100,
    render: (_, record) => (
      <div className="flex justify-center gap-1" onClick={(e) => e.stopPropagation()}>
        <button type="button" aria-label="Edit" onClick={() => alert(`Edit ${record.poNumber}`)} className="cursor-pointer rounded p-1 text-primary hover:bg-primary/10">
          <Pencil className="size-4" />
        </button>
        <button type="button" aria-label="Delete" onClick={() => alert(`Delete ${record.poNumber}`)} className="cursor-pointer rounded p-1 text-danger hover:bg-danger/10">
          <Trash2 className="size-4" />
        </button>
      </div>
    ),
  },
];

export default function Demo() {
  return (
    <Table
      dataSource={orders}
      columns={columns}
      pagination={false}
      scroll={{ x: 'max-content', y: 300 }}
      onRow={(record) => ({ onClick: () => alert(`Open ${record.poNumber}`) })}
    />
  );
}
