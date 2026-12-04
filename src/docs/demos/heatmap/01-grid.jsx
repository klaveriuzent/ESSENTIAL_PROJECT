/**
 * title: Hari × jam
 * title.en: Day × hour
 * description: Setiap sel adalah satu pasangan kategori (di sini hari dan jam pengajuan PR); warnanya satu hue dari terang (sedikit) ke gelap (banyak), dengan skala di bawah. Sel tanpa data diberi abu tipis, berbeda dari nilai 0. Arahkan kursor, atau fokus grafik lalu pakai keempat tombol panah.
 * description.en: Each cell is one pair of categories (here day and hour of PR submissions); its color is one hue from light (few) to dark (many), with the scale below. Cells without data are faint grey, unlike a 0. Hover, or focus the chart and use the four arrow keys.
 */
import { ConfigProvider, Heatmap } from '@/components';

const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const hours = ['07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17'];

// a steady made-up pattern: busy late mornings, quiet lunch, Friday afternoon dip, half-day Saturday
const data = days.flatMap((hari, d) =>
  hours.flatMap((jam, h) => {
    if (d === 5 && h > 4) return [];
    const base = [2, 9, 16, 22, 19, 6, 12, 17, 14, 9, 4][h];
    const day = [1.1, 1.25, 1.05, 1, d === 4 && h > 6 ? 0.45 : 0.9, 0.35][d];
    return [{ hari, jam: `${jam}.00`, pr: Math.round(base * day + ((d * 7 + h * 3) % 5)) }];
  })
);

export default function Demo() {
  return (
    <ConfigProvider locale={{ global: { lang: 'id-ID', numberLocale: 'id-ID' } }}>
      <Heatmap
        data={data}
        xField="jam"
        yField="hari"
        valueField="pr"
        yCategories={days}
        height={260}
        meta={{ pr: { alias: 'PR diajukan' }, hari: { alias: 'Hari' } }}
        locale={{ less: 'Sedikit', more: 'Banyak', noData: 'Tanpa data' }}
        aria-label="Pengajuan PR per hari dan jam"
        className="mx-auto max-w-3xl"
      />
    </ConfigProvider>
  );
}
