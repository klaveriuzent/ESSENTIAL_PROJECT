/**
 * title: Nilai dan jumlah PO
 * title.en: PO value and count
 * description: yField berisi dua field: yang pertama digambar sebagai kolom di sumbu kiri, yang kedua sebagai garis di sumbu kanan. Kedua sumbu diberi keterangan dengan warna seri masing-masing dan berbagi garis bantu yang sama. Pakai hanya untuk dua ukuran yang memang berkaitan; bila tidak, dua grafik terpisah lebih mudah dibaca. Klik legenda untuk menyembunyikan satu seri.
 * description.en: yField holds two fields: the first is drawn as columns on the left axis, the second as a line on the right axis. Each axis is captioned with its series' color and they share the gridlines. Use it only for two measures that belong together; otherwise two separate charts read better. Click the legend to hide a series.
 */
import { ConfigProvider, DualAxes } from '@/components';

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const value = [412, 388, 455, 520, 498, 610, 575, 640, 590, 702, 688, 815];
const count = [38, 35, 41, 44, 40, 52, 47, 55, 49, 58, 54, 63];
const data = months.map((bulan, i) => ({ bulan, nilai: value[i], jumlah: count[i] }));

export default function Demo() {
  return (
    <ConfigProvider locale={{ global: { lang: 'id-ID', numberLocale: 'id-ID' } }}>
      <DualAxes
        data={data}
        xField="bulan"
        yField={['nilai', 'jumlah']}
        height={320}
        meta={{ nilai: { alias: 'Nilai PO (Rp jt)' }, jumlah: { alias: 'Jumlah PO' }, bulan: { alias: 'Bulan' } }}
        aria-label="Nilai dan jumlah PO per bulan 2026"
        className="mx-auto max-w-3xl"
      />
    </ConfigProvider>
  );
}
