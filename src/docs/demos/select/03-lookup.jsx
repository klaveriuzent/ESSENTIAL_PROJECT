/**
 * title: Daftar pencarian berkolom
 * title.en: Lookup with columns
 * description: columns menampilkan pilihan sebagai baris tabel, cocok untuk memilih barang atau vendor dari master data: kode, nama, satuan, dan harga terakhir terlihat sebelum memilih. Mengetik mencari di semua kolom (coba "HLM" atau "pcs"). Setiap option tetap butuh value dan label; label yang tampil di field setelah dipilih. Daftarnya boleh lebih lebar dari field (popupWidth).
 * description.en: columns shows the options as table rows, handy for picking an item or a vendor from master data: code, name, unit, and last price are visible before you choose. Typing searches every column (try "HLM" or "pcs"). Each option still needs value and label; the label is what the field shows once chosen. The list may be wider than the field (popupWidth).
 */
import { useState } from 'react';
import { Select } from '@/components';

const rupiah = (n) => `Rp ${n.toLocaleString('id-ID')}`;

const items = [
  { value: 'HLM-01', label: 'Safety Helmet', code: 'HLM-01', unit: 'pcs', price: 185000, stock: 12 },
  { value: 'GLV-02', label: 'Work Gloves', code: 'GLV-02', unit: 'pair', price: 45000, stock: 80 },
  { value: 'TNR-05', label: 'Printer Toner', code: 'TNR-05', unit: 'pcs', price: 950000, stock: 3 },
  { value: 'PPR-A4', label: 'Office Paper A4', code: 'PPR-A4', unit: 'ream', price: 52000, stock: 140 },
  { value: 'OIL-68', label: 'Hydraulic Oil 68', code: 'OIL-68', unit: 'drum', price: 4200000, stock: 0 },
  { value: 'CBL-T1', label: 'Cable Tray 2 m', code: 'CBL-T1', unit: 'pcs', price: 310000, stock: 25 },
  { value: 'PIP-ST', label: 'Steel Pipe 3/4"', code: 'PIP-ST', unit: 'm', price: 98000, stock: 60, disabled: true },
];

const columns = [
  { title: 'Code', dataIndex: 'code', width: 80 },
  { title: 'Item', dataIndex: 'label' },
  { title: 'Unit', dataIndex: 'unit', width: 56 },
  { title: 'Last price', dataIndex: 'price', width: 110, align: 'right', render: rupiah },
  {
    title: 'Stock',
    dataIndex: 'stock',
    width: 56,
    align: 'right',
    render: (n) => <span className={n === 0 ? 'text-danger dark:text-danger-light' : undefined}>{n}</span>,
  },
];

export default function Demo() {
  const [item, setItem] = useState(null);

  return (
    <div className="max-w-sm space-y-3">
      <Select showSearch allowClear placeholder="Search item code or name" aria-label="Item" options={items} columns={columns} value={item} onChange={(v) => setItem(v ?? null)} />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">value: {JSON.stringify(item)}</p>
    </div>
  );
}
