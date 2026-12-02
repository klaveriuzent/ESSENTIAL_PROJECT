/**
 * title: Dasar
 * title.en: Basic
 * description: Untuk menampilkan detail satu data (read-only), misalnya halaman detail PO. items berisi { label, children }; label kecil kapital tampil di atas nilainya (layout="horizontal" menaruhnya di samping, colon menambah titik dua); title dan extra untuk judul dan tombol di kanan. Jumlah kolom menyesuaikan lebar layar (default 3, di HP 1).
 * description.en: For showing the details of one record (read-only), such as a PO detail page. items hold { label, children }; a small caps label sits above each value (layout="horizontal" puts it beside, colon adds a colon); title and extra for the heading and a button on the right. The number of columns follows the screen width (3 by default, 1 on phones).
 */
import { Pencil } from 'lucide-react';
import { Badge, Button, Descriptions } from '@/components';

const items = [
  { label: 'PO Number', children: 'PO-2026-0012' },
  { label: 'Vendor', children: 'PT Sinar Jaya' },
  { label: 'Status', children: <Badge count="Approved" color="success" /> },
  { label: 'Order date', children: '12 Nov 2026' },
  { label: 'Delivery', children: '30 Nov 2026' },
  { label: 'Amount', children: 'Rp 57.800.000' },
  { label: 'Address', children: 'Jl. Industri No. 12, Bekasi, Jawa Barat 17530', span: 2 },
];

export default function Demo() {
  return (
    <Descriptions
      title="Purchase Order"
      extra={
        <Button size="small" icon={<Pencil />}>
          Edit
        </Button>
      }
      items={items}
    />
  );
}
