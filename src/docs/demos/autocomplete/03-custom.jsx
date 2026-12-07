/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian field dan daftar saran (root, prefix, input, popup, list, option, label, description, empty, ...). optionRender menggambar baris saran sendiri, popupRender menambah isi di bawah daftar, dan popupClassName sama dengan classNames.popup. Setiap bagian bertanda data-slot (auto-complete, auto-complete-option, ...) untuk CSS sendiri.
 * description.en: classNames and styles style the parts of the field and the suggestion list (root, prefix, input, popup, list, option, label, description, empty, ...). optionRender draws a suggestion row yourself, popupRender adds content below the list, and popupClassName is the same as classNames.popup. Every part carries data-slot (auto-complete, auto-complete-option, ...) for your own CSS.
 */
import { AutoComplete } from '@/components';

const ITEMS = [
  { value: 'Kursi kantor ergonomis', description: 'Stok 24 unit' },
  { value: 'Kursi lipat', description: 'Stok 80 unit' },
  { value: 'Toner printer hitam', description: 'Stok 12 dus' },
  { value: 'Helm safety', description: 'Stok 150 unit' },
];

export default function Demo() {
  return (
    <div className="grid max-w-md gap-4">
      <AutoComplete
        options={ITEMS}
        placeholder="Cari barang"
        allowClear
        aria-label="Cari barang"
        className="rounded-full"
        classNames={{ input: 'font-medium', popup: 'rounded-xl', option: 'py-2', description: 'text-primary dark:text-primary-light' }}
        styles={{ popup: { padding: 4 } }}
      />
      <AutoComplete
        options={ITEMS}
        placeholder="Dengan baris dan footer sendiri"
        aria-label="Cari barang (baris sendiri)"
        optionRender={(o) => (
          <span className="flex items-center justify-between gap-3">
            <span className="truncate">{o.value}</span>
            <span className="shrink-0 text-xs text-ink/65 dark:text-ink-dark/65">{o.description}</span>
          </span>
        )}
        popupRender={(menu) => (
          <>
            {menu}
            <div className="border-t border-line px-3 py-2 text-xs text-ink/65 dark:border-line-dark dark:text-ink-dark/65">Tidak ketemu? Ajukan barang baru lewat form permintaan.</div>
          </>
        )}
      />
    </div>
  );
}
