/**
 * title: Kurva halus dan lingkaran
 * title.en: Smooth curves and circles
 * description: smooth menggambar bentuk dengan kurva tertutup yang halus, dan gridShape="circle" membuat cincin grid berbentuk lingkaran. Legenda bisa dipindah ke bawah dengan legend={{ position: 'bottom' }}. Di sini kinerja pribadi, tim, dan departemen pada lima ukuran.
 * description.en: smooth draws the shapes as smooth closed curves, and gridShape="circle" makes round grid rings. The legend moves below with legend={{ position: 'bottom' }}. Here personal, team and department performance on five measures.
 */
import { Radar } from '@/components';

const measures = ['Kutipan', 'Ulasan', 'Hasil kerja', 'Kontribusi', 'Popularitas'];
const levels = {
  Pribadi: [10, 8, 4, 2, 7],
  Tim: [3, 9, 8, 4, 2],
  Departemen: [4, 3, 7, 5, 7],
};
const data = Object.entries(levels).flatMap(([level, values]) => values.map((value, i) => ({ level, measure: measures[i], value })));

export default function Demo() {
  return (
    <Radar
      data={data}
      xField="measure"
      yField="value"
      colorField="level"
      smooth
      gridShape="circle"
      areaOpacity={0.35}
      yAxis={{ max: 10 }}
      legend={{ position: 'bottom' }}
      height={380}
      aria-label="Kinerja pribadi, tim, dan departemen"
    />
  );
}
