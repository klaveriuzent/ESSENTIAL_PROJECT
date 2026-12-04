/**
 * title: Dasar
 * title.en: Basic
 * description: onChange menerima angka (atau null bila kosong). min/max membatasi nilai, step mengatur kenaikan tombol − / + dan tombol panah keyboard, precision mengatur jumlah desimal. Tombol − / + selalu terlihat di kedua sisi dan mati sendiri di batas min/max; controlsLayout="stacked" memakai tombol ▲▼ kecil di kanan yang muncul saat kursor di atasnya.
 * description.en: onChange receives a number (or null when empty). min/max limit the value, step sets the increment of the − / + buttons and arrow keys, precision sets the decimal places. The − / + buttons are always visible at both ends and turn off at min / max; controlsLayout="stacked" uses small ▲▼ buttons at the right that show on hover.
 * control: controlsLayout = sides* | stacked
 */
import { useState } from 'react';
import { InputNumber } from '@/components';

export default function Demo({ controlsLayout = 'sides' }) {
  const [qty, setQty] = useState(3);

  return (
    <div className="grid max-w-xs gap-3">
      <InputNumber controlsLayout={controlsLayout} min={1} max={10} value={qty} onChange={setQty} aria-label="Qty" />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">value: {JSON.stringify(qty)}</p>
      <InputNumber controlsLayout={controlsLayout} step={0.5} precision={2} defaultValue={1.5} aria-label="Weight (kg)" />
      <InputNumber controlsLayout={controlsLayout} disabled defaultValue={7} aria-label="Locked quantity" />
    </div>
  );
}
