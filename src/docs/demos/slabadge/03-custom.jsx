/**
 * title: Teks dan warna sendiri
 * title.en: Own texts and colors
 * description: statusMap mengganti teks, warna, atau ikon per keadaan (ok, warn, over, done, late); label boleh fungsi yang menerima sisa waktu, dan color boleh warna tema atau warna CSS. classNames dan styles mengatur bagiannya (tag, icon, label, time, track, bar).
 * description.en: statusMap changes the text, color or icon per state (ok, warn, over, done, late); label may be a function that gets the time left, and color a theme color or CSS color. classNames and styles style its parts (tag, icon, label, time, track, bar).
 */
import { SlaBadge } from '@/components';

const h = 36e5;
const now = Date.now();

const statusMap = {
  ok: { label: (d) => `Sisa ${d}`, color: '#7c3aed' },
  warn: { label: (d) => `Segera: ${d}` },
  over: { label: (d) => `Lewat ${d}`, color: 'danger' },
};

export default function Demo() {
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <SlaBadge deadline={now + 30 * h} statusMap={statusMap} />
        <SlaBadge deadline={now + 30 * h} statusMap={statusMap} variant="text" />
        <SlaBadge deadline={now - 3 * h} statusMap={statusMap} classNames={{ tag: 'rounded-full px-3' }} />
      </div>
      <SlaBadge
        deadline={now + 6 * h}
        start={now - 18 * h}
        variant="bar"
        statusMap={statusMap}
        className="max-w-sm"
        classNames={{ track: 'h-2.5', time: 'font-medium' }}
      />
    </div>
  );
}
