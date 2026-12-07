/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian field dan popup (root, value, placeholder, arrow, popup, column, option, ...). optionRender mengubah isi baris di kolom, displayRender mengatur cara path terpilih tampil di field, dan popupRender menambah isi di bawah kolom. Setiap bagian bertanda data-slot (cascader, cascader-column, ...) untuk CSS sendiri.
 * description.en: classNames and styles style the parts of the field and the popup (root, value, placeholder, arrow, popup, column, option, ...). optionRender changes a row's content in a column, displayRender sets how the chosen path shows in the field, and popupRender adds content below the columns. Every part carries data-slot (cascader, cascader-column, ...) for your own CSS.
 */
import { Cascader, Tag } from '@/components';
import { LOCATIONS } from './_data.js';

export default function Demo() {
  return (
    <div className="grid max-w-md gap-4">
      <Cascader
        options={LOCATIONS}
        placeholder="Pilih gudang"
        aria-label="Gudang"
        defaultValue={['SIM', 'MDN1', 'WH-MDN-01']}
        // only the last label, with the plant as a small tag
        displayRender={(labels) => (
          <span className="flex items-center gap-2">
            {labels.at(-1)}
            {labels.length > 2 && <Tag className="m-0">{labels[1]}</Tag>}
          </span>
        )}
        classNames={{ popup: 'rounded-xl', column: 'w-52', option: 'py-2' }}
        styles={{ column: { maxHeight: 220 } }}
      />
      <Cascader
        options={LOCATIONS}
        placeholder="Dengan kode di tiap baris"
        aria-label="Gudang (dengan kode)"
        optionRender={(o, { level }) => (
          <span className="flex items-center justify-between gap-2">
            <span className="truncate">{o.label}</span>
            {level === 2 && <span className="font-mono text-xs text-ink/65 dark:text-ink-dark/65">{o.value}</span>}
          </span>
        )}
        popupRender={(menu) => (
          <>
            {menu}
            <div className="border-t border-line px-3 py-2 text-xs text-ink/65 dark:border-line-dark dark:text-ink-dark/65">Gudang baru ditambahkan oleh tim master data.</div>
          </>
        )}
      />
    </div>
  );
}
