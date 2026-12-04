/**
 * title: Centang bertingkat
 * title.en: Cascading checks
 * description: checkable memberi kotak centang di tiap node. Mencentang induk ikut mencentang semua anaknya, dan induk tampil setengah tercentang bila hanya sebagian anaknya dipilih. disableCheckbox mengunci satu node. checkStrictly membuat induk dan anak berdiri sendiri. onCheck menerima semua key yang tercentang beserta halfCheckedKeys.
 * description.en: checkable adds a checkbox to every node. Checking a parent checks all its children, and a parent shows a partial check when only some of its children are checked. disableCheckbox locks one node. checkStrictly makes parents and children independent. onCheck receives every checked key along with halfCheckedKeys.
 * control: checkStrictly = boolean
 */
import { useState } from 'react';
import { Tag, Tree } from '@/components';
import { MATERIALS } from './_data.jsx';

export default function Demo({ checkStrictly = false }) {
  const [checked, setChecked] = useState(['it', 'safety-helmet']);

  return (
    <div className="mx-auto grid max-w-2xl gap-4 sm:grid-cols-2">
      <Tree
        key={String(checkStrictly)}
        treeData={MATERIALS}
        checkable
        checkStrictly={checkStrictly}
        selectable={false}
        defaultExpandAll
        checkedKeys={checked}
        onCheck={setChecked}
        aria-label="Kategori material"
        className="rounded-lg border border-line p-1.5 dark:border-line-dark"
      />
      <div className="grid content-start gap-2">
        <span className="text-sm font-medium">Kategori untuk vendor ini ({checked.length})</span>
        <div className="flex flex-wrap gap-1.5">
          {checked.length ? checked.map((k) => <Tag key={k}>{k}</Tag>) : <span className="text-sm text-ink/65 dark:text-ink-dark/65">Belum ada</span>}
        </div>
      </div>
    </div>
  );
}
