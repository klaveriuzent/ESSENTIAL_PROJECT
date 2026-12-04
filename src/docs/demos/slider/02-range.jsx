/**
 * title: Rentang & format
 * title.en: Range & format
 * description: range memberi dua kenop dan nilainya [awal, akhir]; kenop tidak bisa saling melewati. tooltip.formatter mengatur teks gelembung (mis. format Rupiah). onChangeComplete dipanggil sekali saat selesai menggeser, cocok untuk memuat ulang data daftar.
 * description.en: range gives two handles and the value is [start, end]; the handles cannot pass each other. tooltip.formatter sets the bubble text (e.g. a currency format). onChangeComplete is called once when the drag ends, good for reloading a list.
 */
import { useState } from 'react';
import { Slider } from '@/components';

const rupiah = (v) => `Rp ${v.toLocaleString('id-ID')}`;

export default function Demo() {
  const [price, setPrice] = useState([5_000_000, 20_000_000]);
  const [applied, setApplied] = useState(price);

  return (
    <div className="grid max-w-md gap-3">
      <span className="text-sm font-medium">Nilai PO</span>
      <Slider
        range
        min={0}
        max={50_000_000}
        step={500_000}
        value={price}
        onChange={setPrice}
        onChangeComplete={setApplied}
        tooltip={{ formatter: rupiah }}
        aria-label={['Nilai PO minimum', 'Nilai PO maksimum']}
      />
      <p className="text-sm text-ink/60 dark:text-ink-dark/60">
        {rupiah(price[0])} – {rupiah(price[1])}
      </p>
      <p className="text-sm text-ink/60 dark:text-ink-dark/60">filter dipakai: {JSON.stringify(applied)}</p>
    </div>
  );
}
