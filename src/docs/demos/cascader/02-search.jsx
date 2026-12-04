/**
 * title: Cari & tampilan
 * title.en: Search & display
 * description: showSearch membuat field bisa diketik untuk mencari di seluruh path, mis. "barang jadi" menemukan semua gudang barang jadi di setiap plant; bagian yang cocok ditebalkan. displayRender mengatur isi field, di sini hanya gudang dan plant-nya. Dengan changeOnSelect tingkat mana pun boleh dipilih, cocok untuk cost center yang bisa dibebankan ke induk maupun anaknya.
 * description.en: showSearch lets the field be typed into to search every full path, e.g. "barang jadi" (finished goods) finds the finished goods warehouse of every plant; the matching part is bold. displayRender sets what the field shows, here only the warehouse and its plant. With changeOnSelect any level can be picked, good for cost centers that can be charged at a parent or a child.
 * control: size = middle | small | large
 */
import { Cascader } from '@/components';
import { COST_CENTERS, LOCATIONS } from './_data.js';

export default function Demo({ size = 'middle' }) {
  return (
    <div className="mx-auto grid max-w-md gap-5">
      <div className="grid gap-2">
        <span className="text-sm font-medium">Gudang tujuan (bisa dicari)</span>
        <Cascader
          size={size}
          options={LOCATIONS}
          showSearch
          allowClear
          placeholder="Ketik nama plant atau gudang"
          displayRender={(labels) => (labels.length === 3 ? `${labels[2]} · ${labels[1]}` : labels.join(' / '))}
          locale={{ notFound: 'Tidak ditemukan' }}
          aria-label="Gudang tujuan"
        />
      </div>
      <div className="grid gap-2">
        <span className="text-sm font-medium">Cost center (tingkat mana saja)</span>
        <Cascader size={size} options={COST_CENTERS} changeOnSelect defaultValue={['OPS']} placeholder="Pilih cost center" aria-label="Cost center" />
      </div>
    </div>
  );
}
