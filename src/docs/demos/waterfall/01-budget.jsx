/**
 * title: Dari budget ke realisasi
 * title.en: From budget to realization
 * description: Baris dengan type "total" memulai jumlah berjalan (bila ada nilainya) atau menampilkan jumlah sejauh ini; "subtotal" menampilkan jumlah di tengah jalan. Baris lain adalah kenaikan (biru) atau penurunan (merah); garis putus-putus membawa level dari satu batang ke batang berikutnya. meta.formatter mengatur format angka.
 * description.en: A row with type "total" starts the running sum (when it has a value) or shows the sum so far; "subtotal" shows it midway. Other rows are increases (blue) or decreases (red); dashed lines carry the level from one bar to the next. meta.formatter sets the number format.
 */
import { ConfigProvider, Waterfall } from '@/components';

const data = [
  { pos: 'Budget awal', nilai: 2500, type: 'total' },
  { pos: 'Kenaikan harga', nilai: 180 },
  { pos: 'Tambahan qty', nilai: 95 },
  { pos: 'Negosiasi', nilai: -140 },
  { pos: 'Subtotal', type: 'subtotal' },
  { pos: 'Selisih kurs', nilai: 45 },
  { pos: 'PO dibatalkan', nilai: -210 },
  { pos: 'Realisasi', type: 'total' },
];

const juta = (v) => `${v.toLocaleString('id-ID')} jt`;

export default function Demo() {
  return (
    <ConfigProvider locale={{ global: { lang: 'id-ID', numberLocale: 'id-ID' } }}>
      <Waterfall
        data={data}
        xField="pos"
        yField="nilai"
        height={320}
        meta={{ pos: { alias: 'Pos' }, nilai: { alias: 'Nilai (Rp)', formatter: juta } }}
        locale={{ increase: 'Naik', decrease: 'Turun', total: 'Total', runningTotal: 'Jumlah berjalan' }}
        aria-label="Budget ke realisasi pengadaan 2026"
        className="mx-auto max-w-3xl"
      />
    </ConfigProvider>
  );
}
