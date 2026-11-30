/**
 * title: Bergaris dan tata letak
 * title.en: Bordered and layout
 * description: bordered menampilkan seperti tabel dengan label berlatar abu-abu. span mengatur berapa kolom yang dipakai satu item ('filled' = sisa baris). column bisa angka tetap atau per ukuran layar, mis. { xs: 1, sm: 2, lg: 3 }. layout="vertical" menaruh label di atas nilai, size="small" lebih rapat.
 * description.en: bordered shows a table look with grey labels. span sets how many columns an item takes ('filled' = rest of the row). column can be a fixed number or per screen size, e.g. { xs: 1, sm: 2, lg: 3 }. layout="vertical" puts labels above values, size="small" is more compact.
 */
import { Descriptions } from '@/components';

const items = [
  { label: 'Item', children: 'Safety Helmet' },
  { label: 'Qty', children: '10 pcs' },
  { label: 'Unit price', children: 'Rp 185.000' },
  { label: 'Vendor', children: 'PT Teknik Utama' },
  { label: 'Requester', children: 'Admin Demo' },
  { label: 'Department', children: 'Maintenance' },
  { label: 'Notes', children: 'Color: white, with chin strap. Deliver to warehouse B.', span: 'filled' },
];

export default function Demo() {
  return (
    <div className="space-y-8">
      <Descriptions bordered title="Bordered" column={{ xs: 1, sm: 2, lg: 3 }} items={items} />
      <Descriptions bordered size="small" layout="vertical" title="Vertical, small" column={3} items={items} />
    </div>
  );
}
