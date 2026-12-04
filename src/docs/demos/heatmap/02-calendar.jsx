/**
 * title: Kalender setahun
 * title.en: Year calendar
 * description: Dengan calendar, xField berisi tanggal dan setiap sel adalah satu hari (minggu ke samping, hari ke bawah), cocok untuk aktivitas harian seperti jumlah approval. range menentukan hari pertama dan terakhir; firstDayOfWeek memilih Senin (1) atau Minggu (0) sebagai baris pertama. Nama bulan dan hari mengikuti bahasa dari ConfigProvider.
 * description.en: With calendar, xField holds a date and each cell is one day (weeks across, weekdays down), good for daily activity such as approvals. range sets the first and last day; firstDayOfWeek picks Monday (1) or Sunday (0) as the first row. Month and day names follow the ConfigProvider language.
 */
import { ConfigProvider, Heatmap } from '@/components';

// one value per working day of 2026 from a fixed formula, so the picture is the same every time
const data = [];
for (let t = Date.UTC(2026, 0, 1); t <= Date.UTC(2026, 11, 31); t += 86400000) {
  const d = new Date(t);
  const wd = d.getUTCDay();
  if (wd === 0) continue;
  const month = d.getUTCMonth();
  const closing = d.getUTCDate() >= 22 && d.getUTCDate() <= 26 ? 2.2 : 1; // month-end closing rush
  const n = Math.round(((d.getUTCDate() * 13 + month * 7) % 9) * (wd === 6 ? 0.3 : 1) * closing + (month === 11 ? 3 : 0));
  data.push({ tanggal: d.toISOString().slice(0, 10), approval: n });
}

export default function Demo() {
  return (
    <ConfigProvider locale={{ global: { lang: 'id-ID', numberLocale: 'id-ID' } }}>
      <Heatmap
        calendar
        data={data}
        xField="tanggal"
        valueField="approval"
        range={['2026-01-01', '2026-12-31']}
        meta={{ approval: { alias: 'Approval' }, tanggal: { alias: 'Tanggal' } }}
        locale={{ less: 'Sedikit', more: 'Banyak', noData: 'Libur' }}
        aria-label="Approval harian 2026"
      />
    </ConfigProvider>
  );
}
