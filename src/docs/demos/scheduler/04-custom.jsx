/**
 * title: Atur tampilan baris, slot, dan jadwal
 * title.en: Style the rows, slots, and bookings
 * description: classNames dan styles mengatur bagian jadwal (toolbar, resource, slot, event, ...). resourceRender menggambar ulang kepala baris, di sini dengan kapasitas ruangan. slotClassName memberi class per slot: jam istirahat 12:00–13:00 diberi warna. eventRender (sudah ada) mengatur isi jadwal. Klik slot, seret, dan keyboard tetap jalan.
 * description.en: classNames and styles style the schedule's parts (toolbar, resource, slot, event, ...). resourceRender redraws the row header, here with the room capacity. slotClassName gives classes per slot: the 12:00–13:00 lunch break is tinted. eventRender (already there) sets the booking content. Slot clicks, dragging and keys keep working.
 */
import { Scheduler, Tag } from '@/components';
import { ID_LOCALE, ROOMS, ROOM_EVENTS } from './_data.js';

const lunch = (slot) => {
  const hhmm = slot.start.slice(11, 16);
  return hhmm >= '12:00' && hhmm < '13:00' ? 'bg-warning/10 dark:bg-warning/15' : '';
};

export default function Demo() {
  return (
    <Scheduler
      resources={ROOMS.slice(0, 3)}
      events={ROOM_EVENTS}
      views={['day']}
      locale={ID_LOCALE}
      height={320}
      classNames={{
        toolbar: 'bg-page dark:bg-page-dark',
        title: 'text-sm',
        event: 'rounded-sm shadow-none',
      }}
      styles={{ root: { borderRadius: 12 } }}
      slotClassName={lunch}
      resourceRender={(r) => (
        <span className="flex min-w-0 items-center justify-between gap-2">
          <span className="truncate text-sm font-medium">{r.title}</span>
          {r.capacity && <Tag>{r.capacity} org</Tag>}
        </span>
      )}
    />
  );
}
