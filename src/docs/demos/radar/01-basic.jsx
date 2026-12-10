/**
 * title: Dasar
 * title.en: Basic
 * description: Skor beberapa vendor untuk lima kriteria penilaian. Satu jari-jari per kriteria, satu bentuk per vendor (colorField). Arahkan kursor ke dekat sebuah jari-jari, atau fokuskan grafik lalu tekan panah kiri/kanan, untuk melihat nilai setiap vendor. Klik nama vendor di legenda untuk menyembunyikannya. yAxis={{ max: 10 }} mengunci skala 0 sampai 10.
 * description.en: Scores of a few vendors on five criteria. One spoke per criterion, one shape per vendor (colorField). Hover near a spoke, or focus the chart and press the left/right arrows, to read each vendor's value. Click a vendor in the legend to hide it. yAxis={{ max: 10 }} fixes the scale at 0 to 10.
 * control: smooth = boolean
 * control: gridShape = polygon* | circle
 * control: point = boolean
 */
import { Radar } from '@/components';

const criteria = ['Harga', 'Mutu', 'Ketepatan kirim', 'Layanan', 'Dokumen'];
const scores = {
  'CV Sinar Abadi': [8, 7, 9, 6, 8],
  'PT Mitra Logam': [6, 9, 7, 8, 5],
  'UD Karya Baru': [9, 5, 6, 7, 7],
};
const data = Object.entries(scores).flatMap(([vendor, values]) => values.map((score, i) => ({ vendor, criterion: criteria[i], score })));

export default function Demo({ smooth = false, gridShape = 'polygon', point = false }) {
  return (
    <Radar
      data={data}
      xField="criterion"
      yField="score"
      colorField="vendor"
      smooth={smooth}
      gridShape={gridShape}
      point={point}
      yAxis={{ max: 10 }}
      meta={{ score: { alias: 'Skor' }, criterion: { alias: 'Kriteria' } }}
      aria-label="Skor vendor per kriteria"
    />
  );
}
