/**
 * title: Teks sendiri dan saat habis
 * title.en: Own texts and when time runs out
 * description: locale mengganti teksnya, mis. ke bahasa Indonesia (units mengganti huruf satuan). onExpire dipanggil sekali saat deadline lewat ketika badge sedang tampil; contoh kedua habis dalam 15 detik setelah Reload. format menerima keadaan { remaining, elapsed, tone } untuk teks yang sepenuhnya sendiri.
 * description.en: locale changes the texts, e.g. to Indonesian (units renames the unit letters). onExpire runs once when the deadline passes while the badge is shown; the second example runs out 15 seconds after Reload. format receives the state { remaining, elapsed, tone } for fully own text.
 */
import { SlaBadge, message } from '@/components';

const id = {
  left: (d) => `Sisa ${d}`,
  overdue: (d) => `Terlambat ${d}`,
  doneEarly: (d) => `Selesai ${d} lebih cepat`,
  doneOnTime: 'Selesai tepat waktu',
  doneLate: (d) => `Selesai terlambat ${d}`,
  due: 'Batas',
  units: { d: 'h', h: 'j', m: 'm', s: 'd' },
  lang: 'id',
};

const now = Date.now();

export default function Demo() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <SlaBadge locale={id} deadline={now + 26 * 36e5} />
      <SlaBadge locale={id} deadline={now + 15e3} onExpire={() => message.warning('SLA passed')} />
      <SlaBadge variant="text" deadline={now + 3 * 864e5} format={({ remaining }) => `Due in ${Math.ceil(remaining / 864e5)} working days`} />
    </div>
  );
}
