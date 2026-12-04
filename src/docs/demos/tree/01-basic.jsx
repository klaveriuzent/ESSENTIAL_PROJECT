/**
 * title: Dasar
 * title.en: Basic
 * description: treeData berisi node bersarang { key, title, children, icon, disabled }. Klik baris untuk memilih, klik panah untuk membuka/menutup. Dengan keyboard: panah atas/bawah pindah baris, kanan membuka, kiri menutup atau naik ke induk, Enter memilih. showLine menggambar garis penghubung antar level.
 * description.en: treeData holds nested nodes { key, title, children, icon, disabled }. Click a row to select it, click the arrow to open / close it. With the keyboard: up / down move between rows, right opens, left closes or goes up to the parent, Enter selects. showLine draws guide lines between levels.
 * control: showLine = boolean on
 */
import { useState } from 'react';
import { Tree } from '@/components';
import { ORGANIZATION } from './_data.jsx';

export default function Demo({ showLine = true }) {
  const [selected, setSelected] = useState(['ops-proc']);

  return (
    <div className="mx-auto grid max-w-md gap-3">
      <Tree
        treeData={ORGANIZATION}
        showLine={showLine}
        defaultExpandedKeys={['hq', 'ops']}
        selectedKeys={selected}
        onSelect={setSelected}
        aria-label="Struktur organisasi"
        className="rounded-lg border border-line p-1.5 dark:border-line-dark"
      />
      <p className="text-sm text-ink/65 dark:text-ink-dark/60">Dipilih: {selected.join(', ') || '-'}</p>
    </div>
  );
}
