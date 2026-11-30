/**
 * title: Ukuran, garis, loading, dan teks
 * title.en: Size, borders, loading, and texts
 * description: size mengatur kerapatan baris (large, middle, small), bordered menambah garis antar kolom, loading menampilkan indikator muat. locale mengganti teks bawaan, misalnya ke Bahasa Indonesia, dan pagination.showTotal menampilkan jumlah data.
 * description.en: size sets the row density (large, middle, small), bordered adds lines between columns, loading shows a loading indicator. locale overrides the built-in texts, e.g. in Indonesian, and pagination.showTotal shows the item count.
 */
import { useState } from 'react';
import { Table } from '@/components';
import { formatRupiah, orders } from './_data.js';

const columns = [
  { title: 'PO Number', dataIndex: 'poNumber', width: 150 },
  { title: 'Vendor', dataIndex: 'vendor' },
  { title: 'Amount', dataIndex: 'amount', align: 'right', render: formatRupiah },
];

// Built-in texts can be translated.
const locale = { emptyText: 'Tidak ada data', itemsPerPage: '/ halaman', prevPage: 'Sebelumnya', nextPage: 'Berikutnya' };

export default function Demo() {
  const [size, setSize] = useState('middle');
  const [bordered, setBordered] = useState(true);
  const [loading, setLoading] = useState(false);

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-4 text-sm">
        <div className="flex overflow-hidden rounded border border-line">
          {['large', 'middle', 'small'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSize(s)}
              className={`cursor-pointer px-3 py-1 ${size === s ? 'bg-primary text-white' : 'hover:bg-black/5'}`}
            >
              {s}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={bordered} onChange={(e) => setBordered(e.target.checked)} /> bordered
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={loading} onChange={(e) => setLoading(e.target.checked)} /> loading
        </label>
      </div>
      <Table
        dataSource={orders}
        columns={columns}
        size={size}
        bordered={bordered}
        loading={loading}
        locale={locale}
        scroll={{ x: 'max-content' }}
        pagination={{ pageSize: 5, showSizeChanger: true, pageSizeOptions: [5, 10, 20], showTotal: (total, [from, to]) => `${from}-${to} dari ${total} data` }}
        footer={() => `Total amount: ${formatRupiah(orders.reduce((sum, o) => sum + o.amount, 0))}`}
      />
    </>
  );
}
