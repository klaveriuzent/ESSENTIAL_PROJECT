/**
 * title: Penyerapan anggaran
 * title.en: Budget absorption
 * description: Data per bulan: rencana belanja dan realisasinya. Bulan yang belum berjalan dibiarkan tanpa realisasi, sehingga garisnya berhenti di bulan terakhir. total menetapkan 100% (di sini nilai anggaran setahun); unit="value" menampilkan nominal di sumbu, bukan persen. meta memformat angkanya.
 * description.en: Monthly data: the planned spend and the actual. Months still to come are left without an actual, so its line stops at the last month. total sets 100% (here the year's budget); unit="value" shows amounts on the axis instead of percentages. meta formats the numbers.
 * control: unit = percent* | value
 */
import { ConfigProvider, SCurve, idID } from '@/components';

const data = [
  { month: 'Jan', plan: 120, actual: 95 },
  { month: 'Feb', plan: 180, actual: 160 },
  { month: 'Mar', plan: 260, actual: 240 },
  { month: 'Apr', plan: 340, actual: 390 },
  { month: 'Mei', plan: 420, actual: 455 },
  { month: 'Jun', plan: 460, actual: 470 },
  { month: 'Jul', plan: 440 },
  { month: 'Agu', plan: 380 },
  { month: 'Sep', plan: 300 },
  { month: 'Okt', plan: 240 },
  { month: 'Nov', plan: 160 },
  { month: 'Des', plan: 100 },
];

export default function Demo({ unit = 'percent' }) {
  return (
    <ConfigProvider locale={idID}>
      <SCurve
        data={data}
        xField="month"
        total={3400}
        unit={unit}
        meta={{ month: { alias: 'Bulan' }, plan: { formatter: (v) => `Rp ${Math.round(v).toLocaleString('id-ID')} jt` } }}
        aria-label="Penyerapan anggaran 2027"
      />
    </ConfigProvider>
  );
}
