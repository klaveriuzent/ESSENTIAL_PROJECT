/**
 * title: Mengikuti bagian yang dibaca
 * title.en: Following the section being read
 * description: onChange memberi tahu bagian yang sedang dibaca, mis. untuk judul di header atau progres pengisian form. targetOffset menyisakan ruang di atas bagian setelah diklik (untuk header yang menempel). Pada aplikasi yang router-nya memakai hash (#/halaman), matikan updateHash agar alamat halaman tidak berubah.
 * description.en: onChange tells which section is being read, e.g. for a title in the header or form progress. targetOffset leaves room above a section after a click (for a sticky header). In apps whose router uses the hash (#/page), turn off updateHash so the address does not change.
 */
import { useRef, useState } from 'react';
import { Anchor, Tag } from '@/components';

const parts = [
  ['pol-scope', 'Ruang lingkup'],
  ['pol-limit', 'Batas nilai'],
  ['pol-vendor', 'Pemilihan vendor'],
  ['pol-exception', 'Pengecualian'],
];

export default function Demo() {
  const box = useRef(null);
  const [current, setCurrent] = useState('');
  const title = parts.find(([id]) => `#${id}` === current)?.[1];
  return (
    <div className="flex gap-6">
      <div className="min-w-0 flex-1 overflow-hidden rounded-lg border border-line dark:border-line-dark">
        <div className="flex h-11 items-center gap-2 border-b border-line px-4 text-sm dark:border-line-dark">
          Kebijakan Pembelian {title && <Tag color="blue">{title}</Tag>}
        </div>
        <div ref={box} className="h-60 overflow-y-auto px-5">
          {parts.map(([id, label]) => (
            <section key={id} id={id} className="min-h-48 pt-4">
              <h3 className="mb-2 text-base font-semibold">{label}</h3>
              <p className="text-sm text-ink/70 dark:text-ink-dark/75">Isi pasal {label.toLowerCase()} untuk semua pembelian barang dan jasa di lingkungan perusahaan.</p>
            </section>
          ))}
        </div>
      </div>
      <Anchor
        className="w-44 shrink-0"
        affix={false}
        targetOffset={8}
        getContainer={() => box.current}
        updateHash={false}
        onChange={setCurrent}
        items={parts.map(([id, label]) => ({ href: `#${id}`, title: label }))}
      />
    </div>
  );
}
