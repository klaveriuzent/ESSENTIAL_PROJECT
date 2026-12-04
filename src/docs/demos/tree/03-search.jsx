/**
 * title: Pencarian
 * title.en: Search
 * description: searchValue hanya menampilkan cabang yang cocok, membuka jalurnya, dan menandai teks yang dicari. filterTreeNode bisa dipakai untuk cara cocok sendiri. height membatasi tinggi pohon; sisanya bisa digulir.
 * description.en: searchValue shows only the matching branches, opens the path to them, and marks the searched text. filterTreeNode lets you match your own way. height limits the tree's height; the rest scrolls.
 */
import { useState } from 'react';
import { Input, SearchIcon, Tree } from '@/components';
import { COST_CENTERS, FolderIcon } from './_data.jsx';

export default function Demo() {
  const [search, setSearch] = useState('maint');

  return (
    <div className="mx-auto grid max-w-md gap-2">
      <Input allowClear prefix={<SearchIcon />} placeholder="Cari kode atau nama cost center" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Cari cost center" />
      <Tree
        treeData={COST_CENTERS}
        searchValue={search}
        icon={(node) => (node.children ? <FolderIcon /> : null)}
        height={260}
        locale={{ empty: 'Cost center tidak ditemukan' }}
        aria-label="Cost center"
        className="rounded-lg border border-line p-1.5 dark:border-line-dark"
      />
    </div>
  );
}
