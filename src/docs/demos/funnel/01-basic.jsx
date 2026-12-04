/**
 * title: Alur pengadaan
 * title.en: Procurement flow
 * description: Setiap tahap punya satu nilai; lebar batang mengikuti nilainya dan persentase di kanan adalah konversi dari tahap sebelumnya (↓). Tahap berurutan, jadi warnanya satu hue bertingkat. Arahkan kursor atau fokus grafik lalu pakai panah untuk melihat persentase dari tahap pertama. layout="horizontal" menyusun tahap dari kiri ke kanan.
 * description.en: Each stage has one value; bar width follows it and the percentage on the right is the conversion from the previous stage (↓). Stages are ordered, so they take one hue in steps. Hover, or focus the chart and use the arrows, to see the share of the first stage. layout="horizontal" lays the stages out left to right.
 * control: layout = vertical | horizontal
 */
import { ConfigProvider, Funnel } from '@/components';

const data = [
  { tahap: 'PR diajukan', jumlah: 1240 },
  { tahap: 'PR disetujui', jumlah: 1105 },
  { tahap: 'RFQ terkirim', jumlah: 980 },
  { tahap: 'PO terbit', jumlah: 812 },
  { tahap: 'Barang diterima', jumlah: 760 },
  { tahap: 'Invoice dibayar', jumlah: 655 },
];

export default function Demo({ layout = 'vertical' }) {
  return (
    <ConfigProvider locale={{ global: { lang: 'id-ID', numberLocale: 'id-ID' } }}>
      <Funnel
        data={data}
        xField="tahap"
        yField="jumlah"
        layout={layout}
        height={layout === 'vertical' ? 320 : 260}
        meta={{ tahap: { alias: 'Tahap' }, jumlah: { alias: 'Dokumen' } }}
        locale={{ conversion: 'Konversi', ofFirst: 'Dari tahap pertama', stage: 'Tahap' }}
        aria-label="Alur pengadaan bulan ini"
        className="mx-auto max-w-2xl"
      />
    </ConfigProvider>
  );
}
