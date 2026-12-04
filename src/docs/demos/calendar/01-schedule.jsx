/**
 * title: Jadwal bulanan
 * title.en: Monthly schedule
 * description: events menaruh jadwal di sel tanggalnya (warna: primary, success, warning, danger, info, default, atau warna CSS); lebih dari maxEvents baris jadi "+n lainnya" yang membuka daftar lengkap. Klik tanggal untuk memilih, atau fokus kalender lalu pakai panah, PageUp/PageDown (bulan), Home/End, dan Enter. Tombol Bulan/Tahun mengganti tampilan; di tampilan tahun setiap bulan menunjukkan jumlah jadwalnya. locale dan firstDayOfWeek={1} membuat kalender berbahasa Indonesia dan dimulai hari Senin.
 * description.en: events puts schedules in their day's cell (colors: primary, success, warning, danger, info, default, or a CSS color); more than maxEvents lines become "+n more", which opens the full list. Click a date to select it, or focus the calendar and use the arrows, PageUp/PageDown (months), Home/End, and Enter. The Month/Year switch changes the view; in the year view each month shows its number of events. locale and firstDayOfWeek={1} give an Indonesian calendar that starts on Monday.
 */
import { useState } from 'react';
import { Calendar } from '@/components';
import { EVENTS, ID_LOCALE, day } from './_data.js';

export default function Demo() {
  const [date, setDate] = useState(day(15));
  const [clicked, setClicked] = useState(null);
  const list = EVENTS.filter((e) => e.date === date);

  return (
    <div className="grid gap-4">
      <Calendar value={date} onChange={setDate} events={EVENTS} onEventClick={(e) => setClicked(e.title)} firstDayOfWeek={1} locale={ID_LOCALE} aria-label="Jadwal purchasing" />
      <div className="rounded-lg border border-line p-3 text-sm dark:border-line-dark">
        <p className="font-medium">
          {date} · {list.length ? `${list.length} jadwal` : 'tidak ada jadwal'}
        </p>
        {list.length > 0 && (
          <ul className="mt-1 list-disc pl-5 text-ink/70 dark:text-ink-dark/70">
            {list.map((e) => (
              <li key={e.title}>{e.title}</li>
            ))}
          </ul>
        )}
        {clicked && <p className="mt-2 text-xs text-ink/65 dark:text-ink-dark/65">onEventClick: {clicked}</p>}
      </div>
    </div>
  );
}
