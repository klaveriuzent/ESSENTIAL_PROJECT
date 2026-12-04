/**
 * title: Dasar, langkah menit, dan batas jam
 * title.en: Basic, minute steps, and time limits
 * description: Jam bisa diketik (08:30, 08.30, atau 0830) atau dipilih dari kolom jam dan menit. Di dalam panel, panah atas/bawah mengganti nilai kolom, panah kiri/kanan pindah kolom, Enter memilih, Esc membatalkan. Nilainya teks 24 jam 'HH:mm' ('HH:mm:ss' dengan showSeconds). minuteStep membatasi menit ke kelipatan tertentu (jam yang diketik dibulatkan ke langkah terdekat); min/max dan disabledTime menonaktifkan jam di luar jam kerja atau jam istirahat. use12Hours menampilkan format 12 jam dengan kolom AM/PM.
 * description.en: Type a time (08:30, 08.30, or 0830) or pick it from the hour and minute columns. In the panel, up/down arrows change the column's value, left/right arrows switch columns, Enter picks, Esc cancels. The value is a 24-hour string 'HH:mm' ('HH:mm:ss' with showSeconds). minuteStep limits minutes to a multiple (typed times round to the nearest step); min/max and disabledTime turn off times outside working hours or during a break. use12Hours shows the 12-hour format with an AM/PM column.
 */
import { useState } from 'react';
import { TimePicker } from '@/components';

// istirahat siang 12:00 - 12:59 tidak bisa dipilih
const lunchBreak = () => ({ disabledHours: () => [12] });

const Row = ({ label, children }) => (
  <label className="grid gap-1 text-sm">
    <span className="text-ink/65 dark:text-ink-dark/65">{label}</span>
    {children}
  </label>
);

export default function Demo() {
  const [time, setTime] = useState('08:30');

  return (
    <div className="grid max-w-md gap-4 sm:grid-cols-2">
      <div className="grid gap-1">
        <Row label="Jam mulai shift">
          <TimePicker value={time} onChange={setTime} />
        </Row>
        <p className="text-sm text-ink/65 dark:text-ink-dark/65">value: {JSON.stringify(time)}</p>
      </div>
      <Row label="Jadwal kirim (tiap 15 menit)">
        <TimePicker minuteStep={15} defaultValue="10:15" />
      </Row>
      <Row label="Jam kerja, tanpa istirahat siang">
        <TimePicker min="08:00" max="17:00" minuteStep={30} disabledTime={lunchBreak} placeholder="08:00 - 17:00" />
      </Row>
      <Row label="Dengan detik">
        <TimePicker showSeconds secondStep={5} defaultValue="07:45:30" />
      </Row>
      <Row label="Format 12 jam">
        <TimePicker use12Hours minuteStep={5} defaultValue="14:20" />
      </Row>
      <Row label="Hanya baca">
        <TimePicker readOnly defaultValue="16:00" />
      </Row>
      <Row label="Ukuran kecil, filled">
        <TimePicker size="small" variant="filled" defaultValue="09:00" />
      </Row>
      <Row label="Nonaktif">
        <TimePicker disabled defaultValue="13:00" />
      </Row>
    </div>
  );
}
