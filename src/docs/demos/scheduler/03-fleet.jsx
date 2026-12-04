/**
 * title: Kendaraan dan pengemudi dengan isi kustom
 * title.en: Vehicles and drivers with custom content
 * description: Resource tidak harus ruang: di sini kendaraan operasional dan pengemudi, dikelompokkan dengan group. eventRender mengganti isi jadwal dengan tujuan dan pengemudi; nama lengkap untuk pembaca layar tetap dibuat otomatis. status 'pending' dan 'tentative' tampil bergaris putus-putus, dan dua tugas yang bertabrakan untuk Joko Susilo terlihat bertumpuk. Jam 06.00 sampai 20.00 dengan slot satu jam (slotMinutes={60}); di HP grid bergeser ke samping dengan kolom nama tetap di kiri.
 * description.en: Resources need not be rooms: here operational vehicles and drivers, grouped with group. eventRender replaces the booking content with the destination and driver; the full name for screen readers is still built automatically. Status 'pending' and 'tentative' show a dashed border, and two clashing jobs for Joko Susilo show stacked. Hours 06:00 to 20:00 with one-hour slots (slotMinutes={60}); on phones the grid scrolls sideways with the name column fixed on the left.
 */
import { MapPin, UserRound } from 'lucide-react';
import { message, Scheduler } from '@/components';
import { FLEET, ID_LOCALE, TRIPS } from './_data.js';

export default function Demo() {
  return (
    <Scheduler
      resources={FLEET}
      events={TRIPS}
      views={['day']}
      startHour={6}
      endHour={20}
      slotMinutes={60}
      slotWidth={64}
      laneHeight={60}
      onSlotClick={({ resource, start, end }) => message.info(`Ajukan ${FLEET.find((r) => r.key === resource).title}, ${start.slice(11)}–${end.slice(11)}`)}
      locale={{ ...ID_LOCALE, resource: 'Kendaraan / pengemudi' }}
      aria-label="Jadwal kendaraan operasional"
      eventRender={(e) => (
        <>
          <span className="block truncate font-semibold">{e.title}</span>
          {e.to && (
            <span className="flex items-center gap-1 truncate">
              <MapPin className="size-3 shrink-0" />
              {e.to}
            </span>
          )}
          {e.who && e.who !== '-' && (
            <span className="flex items-center gap-1 truncate">
              <UserRound className="size-3 shrink-0" />
              {e.who}
            </span>
          )}
        </>
      )}
    />
  );
}
