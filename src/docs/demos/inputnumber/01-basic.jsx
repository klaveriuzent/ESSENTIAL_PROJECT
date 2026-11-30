/**
 * title: Dasar
 * title.en: Basic
 * description: onChange menerima angka (atau null bila kosong). min/max membatasi nilai, step mengatur kenaikan tombol ▲▼ dan tombol panah keyboard, precision mengatur jumlah desimal.
 * description.en: onChange receives a number (or null when empty). min/max limit the value, step sets the increment of the ▲▼ buttons and arrow keys, precision sets the decimal places.
 */
import { useState } from 'react';
import { InputNumber } from '@/components';

export default function Demo() {
  const [qty, setQty] = useState(3);

  return (
    <div className="grid max-w-xs gap-3">
      <InputNumber min={1} max={10} value={qty} onChange={setQty} />
      <p className="text-sm text-ink/60">value: {JSON.stringify(qty)}</p>
      <InputNumber step={0.5} precision={2} defaultValue={1.5} />
      <InputNumber disabled defaultValue={7} />
    </div>
  );
}
