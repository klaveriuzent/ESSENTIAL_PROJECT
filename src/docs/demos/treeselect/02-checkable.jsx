/**
 * title: Banyak pilihan & centang
 * title.en: Multiple & checkboxes
 * description: multiple memilih beberapa node sebagai tag. treeCheckable memberi kotak centang bertingkat; showCheckedStrategy menentukan isi nilainya — child: hanya daun, parent: induk yang tercentang penuh menggantikan anaknya, all: semuanya. maxTagCount membatasi tag yang tampil dan sisanya diringkas jadi +n.
 * description.en: multiple picks several nodes as tags. treeCheckable adds cascading checkboxes; showCheckedStrategy sets what the value holds — child: only leaves, parent: a fully checked parent replaces its children, all: everything. maxTagCount limits the tags shown and folds the rest into +n.
 * control: showCheckedStrategy = child* | parent | all
 */
import { useState } from 'react';
import { TreeSelect } from '@/components';
import { MATERIALS, ORGANIZATION } from '../tree/_data.jsx';

export default function Demo({ showCheckedStrategy = 'child' }) {
  const [categories, setCategories] = useState(['it', 'safety-boots']);
  const [units, setUnits] = useState(['ops-proc', 'fin-ap']);

  return (
    <div className="mx-auto grid max-w-md gap-6">
      <div className="grid gap-1.5">
        <span className="text-sm font-medium">Kategori material vendor (treeCheckable)</span>
        <TreeSelect
          treeData={MATERIALS}
          treeCheckable
          showCheckedStrategy={showCheckedStrategy}
          value={categories}
          onChange={setCategories}
          maxTagCount={3}
          allowClear
          placeholder="Pilih kategori"
          aria-label="Kategori material"
        />
        <span className="text-xs break-all text-ink/50 dark:text-ink-dark/50">value: {JSON.stringify(categories)}</span>
      </div>
      <div className="grid gap-1.5">
        <span className="text-sm font-medium">Unit yang boleh melihat PR (multiple)</span>
        <TreeSelect treeData={ORGANIZATION} multiple value={units} onChange={setUnits} treeDefaultExpandAll placeholder="Pilih unit" aria-label="Unit" />
      </div>
    </div>
  );
}
