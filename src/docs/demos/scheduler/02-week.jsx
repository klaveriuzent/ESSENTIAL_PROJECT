/**
 * title: Tampilan minggu
 * title.en: Week view
 * description: view="week" menaruh ruang dan alat ke bawah dan hari ke samping; setiap sel mendaftar jadwal hari itu dengan jamnya, dan strip tipis di atasnya menunjukkan bagian jam kerja yang terisi (hijau = kosong). weekDays={5} menampilkan Senin sampai Jumat, group mengelompokkan baris. Klik sel (atau Enter saat sel difokus) memanggil onSlotClick dengan slot kosong pertama hari itu. Jadwal beberapa hari (kamera dipinjam cabang) muncul di setiap harinya. Tombol Hari/Minggu berganti tampilan, panah dan Hari ini berpindah minggu.
 * description.en: view="week" puts rooms and equipment down and days across; each cell lists that day's bookings with their times, and a thin strip on top shows which part of the working hours is taken (green = free). weekDays={5} shows Monday to Friday, group groups the rows. Clicking a cell (or Enter on a focused cell) calls onSlotClick with the first free slot of that day. A booking over several days (the camera lent to a branch) appears on each of its days. The Day/Week switch changes the view, the arrows and Today move by a week.
 * control: weekDays = 5* | 7
 */
import { useState } from 'react';
import { Scheduler } from '@/components';
import { ID_LOCALE, WEEK_EVENTS, WEEK_RESOURCES } from './_data.js';

export default function Demo({ weekDays = 5 }) {
  const [picked, setPicked] = useState(null);
  return (
    <div className="grid gap-3">
      <Scheduler
        resources={WEEK_RESOURCES}
        events={WEEK_EVENTS}
        defaultView="week"
        weekDays={Number(weekDays)}
        startHour={8}
        endHour={17}
        onSlotClick={setPicked}
        onEventClick={(e) =>
          setPicked({
            event: e.title,
            resource: e.resource,
            start: e.start,
            end: e.end,
          })
        }
        locale={ID_LOCALE}
        aria-label="Jadwal ruang dan peralatan"
      />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65" aria-live="polite">
        {picked ? <code className="text-xs">{JSON.stringify(picked)}</code> : 'Klik sel atau jadwal untuk melihat nilai yang dikirim.'}
      </p>
    </div>
  );
}
