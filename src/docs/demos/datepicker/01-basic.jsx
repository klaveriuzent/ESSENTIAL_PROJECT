/**
 * title: Dasar dan jenis picker
 * title.en: Basic and picker types
 * description: picker date (default) punya panel kalender sendiri: tanggal bisa diketik (YYYY-MM-DD) atau dipilih, dan bisa memakai panah, PageUp/PageDown, serta Enter. Nilainya berupa teks biasa. picker week, month, time, dan showTime memakai input bawaan browser. min/max membatasi tanggal yang bisa dipilih.
 * description.en: The date picker (default) has its own calendar panel: type a date (YYYY-MM-DD) or pick one, with arrow keys, PageUp/PageDown, and Enter. Values are plain strings. The week, month, time pickers and showTime use the browser's input. min/max limit the selectable dates.
 */
import { useState } from 'react';
import { DatePicker } from '@/components';

export default function Demo() {
  const [date, setDate] = useState('2026-11-30');

  return (
    <div className="grid max-w-xs gap-3">
      <DatePicker value={date} onChange={setDate} />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">value: {JSON.stringify(date)}</p>
      <DatePicker picker="month" defaultValue="2026-11" />
      <DatePicker picker="week" />
      <DatePicker picker="time" defaultValue="08:30" />
      <DatePicker showTime defaultValue="2026-11-30T14:00" />
      <DatePicker min="2026-11-01" max="2026-12-31" placeholder="Only Nov - Dec 2026" />
    </div>
  );
}
