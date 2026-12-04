/**
 * title: Dasar
 * title.en: Basic
 * description: onChange menerima angka setiap kali kenop bergeser. Klik di mana saja pada jalur untuk melompat ke sana, atau fokus kenop lalu pakai panah, PageUp/PageDown (10 langkah), Home/End. Bisa digabung dengan InputNumber agar nilainya juga bisa diketik.
 * description.en: onChange receives the number on every move. Click anywhere on the rail to jump there, or focus the handle and use the arrows, PageUp/PageDown (10 steps), Home/End. Pair it with InputNumber so the value can also be typed.
 * control: size = default | small
 */
import { useState } from 'react';
import { InputNumber, Slider } from '@/components';

export default function Demo({ size = 'default' }) {
  const [qty, setQty] = useState(30);

  return (
    <div className="grid max-w-md gap-5">
      <div className="flex items-center gap-4">
        <Slider size={size} value={qty} onChange={setQty} aria-label="Jumlah" />
        <InputNumber className="w-28 shrink-0" size={size === 'small' ? 'small' : 'middle'} min={0} max={100} value={qty} onChange={(v) => setQty(v ?? 0)} aria-label="Jumlah" />
      </div>
      <Slider size={size} defaultValue={0.4} min={0} max={1} step={0.05} aria-label="Bobot" />
      <Slider size={size} defaultValue={60} disabled aria-label="Nonaktif" />
    </div>
  );
}
