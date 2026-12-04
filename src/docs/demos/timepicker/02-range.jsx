/**
 * title: Rentang jam rapat
 * title.en: Meeting time range
 * description: TimePicker.RangePicker memilih jam mulai dan jam selesai dalam satu kotak. Kolom jam selesai hanya menawarkan waktu setelah jam mulai; memilih jam mulai yang sama atau lewat dari jam selesai mengosongkan jam selesai. Nilainya ['HH:mm', 'HH:mm'], dengan null untuk bagian yang belum diisi, atau null bila keduanya kosong.
 * description.en: TimePicker.RangePicker picks a start and an end time in one box. The end column only offers times after the start; picking a start at or after the end clears the end. The value is ['HH:mm', 'HH:mm'], with null for a part not filled in yet, or null when both are empty.
 */
import { useState } from 'react';
import { TimePicker } from '@/components';

const { RangePicker } = TimePicker;

const minutes = (v) => {
  const [h, m] = v.split(':').map(Number);
  return h * 60 + m;
};

function duration([start, end] = []) {
  if (!start || !end) return 'Pilih jam mulai dan jam selesai';
  const total = minutes(end) - minutes(start);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `Durasi rapat: ${h ? `${h} jam ` : ''}${m ? `${m} menit` : ''}`.trim();
}

export default function Demo() {
  const [meeting, setMeeting] = useState(['09:00', '10:30']);

  return (
    <div className="grid max-w-sm gap-3">
      <RangePicker aria-label="Jam rapat koordinasi" minuteStep={15} min="07:00" max="18:00" value={meeting} onChange={setMeeting} />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">
        {duration(meeting ?? [])} &middot; value: {JSON.stringify(meeting)}
      </p>
      <RangePicker aria-label="Jam layanan gudang" minuteStep={30} placeholder={['Buka', 'Tutup']} />
    </div>
  );
}
