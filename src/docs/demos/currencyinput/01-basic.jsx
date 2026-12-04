/**
 * title: Dasar
 * title.en: Basic
 * description: Ketik angka saja; titik ribuan muncul otomatis dan kursor tetap di tempatnya. onChange menerima angka mentah (atau null bila kosong), siap disimpan. precision menambah desimal (dengan koma), min/max diterapkan saat isian ditinggalkan, dan semua props Input (size, status, variant, allowClear) berlaku.
 * description.en: Just type digits; the thousands dots appear by themselves and the caret stays put. onChange receives the plain number (or null when empty), ready to save. precision adds decimals (after a comma), min / max apply when the field loses focus, and every Input prop (size, status, variant, allowClear) works.
 * control: precision = 0* | 2
 * control: variant = outlined* | filled | underlined
 */
import { useState } from 'react';
import { CurrencyInput } from '@/components';

export default function Demo({ precision = '0', variant = 'outlined' }) {
  const [price, setPrice] = useState(1250000);
  const [budget, setBudget] = useState(null);

  return (
    <div className="grid max-w-md gap-4">
      <label className="grid gap-1.5 text-sm">
        Unit price
        <CurrencyInput value={price} onChange={setPrice} precision={Number(precision)} variant={variant} allowClear />
      </label>
      <label className="grid gap-1.5 text-sm">
        Budget (max Rp 50.000.000)
        <CurrencyInput value={budget} onChange={setBudget} max={50000000} placeholder="0" precision={Number(precision)} variant={variant} />
      </label>
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">
        value: {JSON.stringify(price)} · {JSON.stringify(budget)}
      </p>
    </div>
  );
}
