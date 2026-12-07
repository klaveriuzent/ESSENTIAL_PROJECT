/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian field dan dropdown (root, tag, more, value, placeholder, popup, tree, ...). treeTitleRender mengubah isi tiap baris pohon, notFoundContent tampil saat pencarian kosong, dan popupRender menambah isi di bawah pohon. Setiap bagian bertanda data-slot (tree-select, tree-select-tag, ...) untuk CSS sendiri.
 * description.en: classNames and styles style the parts of the field and the dropdown (root, tag, more, value, placeholder, popup, tree, ...). treeTitleRender changes each tree row's content, notFoundContent shows when a search finds nothing, and popupRender adds content below the tree. Every part carries data-slot (tree-select, tree-select-tag, ...) for your own CSS.
 */
import { TreeSelect } from '@/components';
import { COST_CENTERS } from '../tree/_data.jsx';

export default function Demo() {
  return (
    <div className="grid max-w-md gap-4">
      <TreeSelect
        treeData={COST_CENTERS}
        multiple
        maxTagCount={2}
        treeDefaultExpandAll
        placeholder="Pilih pusat biaya"
        aria-label="Pusat biaya"
        notFoundContent="Pusat biaya tidak ditemukan"
        classNames={{ tag: 'bg-primary/10 text-primary dark:text-primary-light', more: 'font-medium', popup: 'rounded-xl' }}
        styles={{ popup: { padding: 8 } }}
      />
      <TreeSelect
        treeData={COST_CENTERS}
        showSearch
        placeholder="Dengan judul dan footer sendiri"
        aria-label="Pusat biaya (judul sendiri)"
        treeTitleRender={(node) => (
          <span className="flex items-center gap-2">
            <span className="font-mono text-xs text-ink/65 dark:text-ink-dark/65">{node.key}</span>
            {node.title}
          </span>
        )}
        popupRender={(menu) => (
          <>
            {menu}
            <div className="mt-1 border-t border-line px-2 pt-2 text-xs text-ink/65 dark:border-line-dark dark:text-ink-dark/65">Struktur mengikuti master data keuangan.</div>
          </>
        )}
      />
    </div>
  );
}
