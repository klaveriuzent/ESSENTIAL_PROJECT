/**
 * title: Atur tampilan dan isi daftar
 * title.en: Style the parts and the list
 * description: classNames dan styles mengatur bagian di dalam Select (root, value, placeholder, tag, search, arrow, clear, popup, header, list, group, option, empty); classNames.popup sampai ke daftar yang terbuka. optionRender mengatur isi tiap baris, popupRender membungkus daftar sehingga bisa ditambah tombol "Tambah vendor" di bawahnya, dan option berbentuk { label, options } menjadi kelompok berjudul. Di mode multiple, tagRender menggambar sendiri pilihan yang sudah dipilih.
 * description.en: classNames and styles style the parts inside the Select (root, value, placeholder, tag, search, arrow, clear, popup, header, list, group, option, empty); classNames.popup reaches the open list. optionRender sets each row's content, popupRender wraps the list so an "Add vendor" button can sit under it, and an option shaped { label, options } becomes a titled group. In multiple mode, tagRender draws the chosen values yourself.
 */
import { useState } from 'react';
import { Button, Select, Tag } from '@/components';

const initial = [
  {
    label: 'Lokal',
    options: [
      { value: 'alfa', label: 'PT Alfa Jaya', city: 'Jakarta', rating: 'A' },
      { value: 'beta', label: 'CV Beta Makmur', city: 'Bandung', rating: 'B' },
    ],
  },
  {
    label: 'Luar kota',
    options: [
      { value: 'gama', label: 'UD Gama Sentosa', city: 'Medan', rating: 'A' },
      { value: 'delta', label: 'PT Delta Niaga', city: 'Makassar', rating: 'C' },
    ],
  },
];

export default function Demo() {
  const [groups, setGroups] = useState(initial);
  const [vendor, setVendor] = useState('alfa');
  const [items, setItems] = useState(['paper', 'toner']);

  const addVendor = () => {
    const n = groups[0].options.length + 1;
    const option = { value: `baru-${n}`, label: `Vendor baru ${n}`, city: 'Jakarta', rating: '-' };
    setGroups(([local, ...others]) => [{ ...local, options: [...local.options, option] }, ...others]);
    setVendor(option.value);
  };

  return (
    <div className="grid max-w-md gap-4">
      <Select
        aria-label="Vendor"
        options={groups}
        value={vendor}
        onChange={setVendor}
        showSearch
        className="rounded-full"
        classNames={{ value: 'font-medium', popup: 'rounded-xl', group: 'uppercase tracking-wide' }}
        optionRender={(o, { selected }) => (
          <span className="flex items-center justify-between gap-2">
            <span>
              <span className={selected ? 'font-semibold' : undefined}>{o.label}</span>
              <span className="ml-2 text-xs text-ink/65 dark:text-ink-dark/65">{o.city}</span>
            </span>
            <Tag color={o.rating === 'A' ? 'success' : 'default'}>{o.rating}</Tag>
          </span>
        )}
        popupRender={(menu) => (
          <>
            {menu}
            <div className="border-t border-line p-1 dark:border-line-dark">
              <Button type="text" block onClick={addVendor}>
                + Tambah vendor
              </Button>
            </div>
          </>
        )}
      />
      <Select
        aria-label="Barang"
        mode="multiple"
        value={items}
        onChange={setItems}
        options={[
          { value: 'paper', label: 'Kertas A4' },
          { value: 'toner', label: 'Toner printer' },
          { value: 'pen', label: 'Pulpen' },
          { value: 'folder', label: 'Map plastik' },
        ]}
        tagRender={({ label, closable, onClose }) => (
          <Tag color="processing" closable={closable} onClose={onClose}>
            {label}
          </Tag>
        )}
      />
    </div>
  );
}
