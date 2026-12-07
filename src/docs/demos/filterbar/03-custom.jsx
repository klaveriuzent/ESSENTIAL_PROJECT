/**
 * title: Atur tampilan chip dan tombol
 * title.en: Style the chips and buttons
 * description: classNames dan styles mengatur bagian baris filter: search, chip, add, clear, actions, saved, popup (hanya class). chipRender menggambar ulang isi chip, di sini nama field tebal lalu nilainya; klik chip tetap membuka pengisian dan × tetap menghapus.
 * description.en: classNames and styles style the filter bar's parts: search, chip, add, clear, actions, saved, popup (class only). chipRender redraws a chip's content, here the field name in bold then its value; clicking the chip still opens the editor and × still removes it.
 */
import { useState } from 'react';
import { FilterBar } from '@/components';

const fields = [
  {
    key: 'status',
    label: 'Status',
    type: 'select',
    options: [
      { value: 'pending', label: 'Menunggu' },
      { value: 'approved', label: 'Disetujui' },
    ],
  },
  { key: 'vendor', label: 'Vendor', type: 'select', options: [{ value: 'alfa', label: 'PT Alfa Jaya' }, { value: 'beta', label: 'CV Beta Mandiri' }] },
  { key: 'amount', label: 'Nilai', type: 'number' },
];

export default function Demo() {
  const [filters, setFilters] = useState([{ field: 'status', op: 'in', value: ['pending'] }]);
  return (
    <FilterBar
      fields={fields}
      value={filters}
      onChange={setFilters}
      search={{ placeholder: 'Cari nomor PO…' }}
      classNames={{
        chip: 'rounded-full',
        add: 'rounded-full border-solid',
        clear: 'text-danger hover:bg-danger/10',
        popup: 'rounded-xl',
      }}
      chipRender={(filter, { field, text }) => (
        <span className="flex min-w-0 items-center gap-1">
          <span className="font-semibold">{field.label}:</span>
          <span className="truncate">{text}</span>
        </span>
      )}
    />
  );
}
