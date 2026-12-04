/**
 * title: Tanpa pita
 * title.en: Without bands
 * description: Tanpa ranges, busur nilai memakai warna primary (atau prop color). min dan max bisa berapa saja, mis. hari rata-rata proses approval dari 0 sampai 10.
 * description.en: Without ranges, the value arc uses the primary color (or the color prop). min and max can be anything, e.g. average approval days from 0 to 10.
 */
import { ConfigProvider, Gauge } from '@/components';

export default function Demo() {
  return (
    <ConfigProvider locale={{ global: { lang: 'id-ID', numberLocale: 'id-ID' } }}>
      <div className="mx-auto grid max-w-xl gap-6 sm:grid-cols-2">
        <Gauge value={91.4} formatter={(v) => `${v.toLocaleString('id-ID')}%`} title="pengiriman tepat waktu" target={95} locale={{ target: 'Target' }} aria-label="Pengiriman tepat waktu" />
        <Gauge value={2.6} min={0} max={10} formatter={(v) => `${v.toLocaleString('id-ID')} hari`} title="rata-rata approval" color="var(--color-chart-7)" aria-label="Rata-rata waktu approval" />
      </div>
    </ConfigProvider>
  );
}
