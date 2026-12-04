/**
 * title: Penerima email
 * title.en: Email recipients
 * description: Ketik lalu tekan Enter atau koma untuk menjadikannya chip; Backspace di field kosong menghapus chip terakhir. Menempel "a@x.id, b@x.id; c@x.id" langsung menambah semuanya. validate menolak isian yang salah (teksnya tetap di field untuk diperbaiki, dengan pesan di bawah), duplikat diabaikan, dan maxCount membatasi jumlahnya. onChange menerima array string.
 * description.en: Type and press Enter or a comma to make a chip; Backspace in an empty field removes the last chip. Pasting "a@x.id, b@x.id; c@x.id" adds them all at once. validate rejects wrong entries (the text stays in the field to fix, with a message below), duplicates are ignored, and maxCount limits how many. onChange receives an array of strings.
 */
import { useState } from 'react';
import { TagInput } from '@/components';

const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

export default function Demo() {
  const [cc, setCc] = useState(['purchasing@alfainti.example', 'budi.santoso@alfainti.example']);

  return (
    <div className="mx-auto grid max-w-lg gap-2">
      <span className="text-sm font-medium">CC email PO ke vendor</span>
      <TagInput
        value={cc}
        onChange={setCc}
        tokenSeparators={[',', ';', ' ']}
        validate={(v) => isEmail(v) || 'Alamat email tidak valid'}
        maxCount={6}
        placeholder="nama@perusahaan.co.id"
        tagProps={(tag) => (tag.endsWith('@alfainti.example') ? {} : { className: 'bg-warning/15 dark:bg-warning/20', title: 'Alamat di luar perusahaan' })}
        locale={{ duplicate: (t) => `${t} sudah ada`, max: (n) => `Maksimal ${n} penerima`, remove: (t) => `Hapus ${t}` }}
        aria-label="CC email"
      />
      <p className="text-xs text-ink/65 dark:text-ink-dark/65">Alamat di luar domain perusahaan diberi warna kuning. Maksimal 6 penerima.</p>
    </div>
  );
}
