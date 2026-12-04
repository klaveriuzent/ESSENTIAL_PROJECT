/**
 * title: Dibandingkan periode lalu
 * title.en: Compared with last period
 * description: compareField menambahkan nilai kedua per tahap (mis. bulan lalu) sebagai garis putus-putus, sehingga terlihat tahap mana yang menyusut atau bertambah. Tooltip menampilkan keduanya.
 * description.en: compareField adds a second value per stage (e.g. last month) as a dashed outline, so you can see which stages shrank or grew. The tooltip shows both.
 */
import { ConfigProvider, Funnel } from '@/components';

const data = [
  { tahap: 'PR', ini: 420, lalu: 380 },
  { tahap: 'PO', ini: 318, lalu: 330 },
  { tahap: 'GR', ini: 290, lalu: 270 },
  { tahap: 'Invoice', ini: 244, lalu: 251 },
];

export default function Demo() {
  return (
    <ConfigProvider locale={{ global: { lang: 'id-ID', numberLocale: 'id-ID' } }}>
      <Funnel
        data={data}
        xField="tahap"
        yField="ini"
        compareField="lalu"
        height={240}
        meta={{ ini: { alias: 'Desember' }, lalu: { alias: 'November' } }}
        locale={{ conversion: 'Konversi', ofFirst: 'Dari tahap pertama', stage: 'Tahap' }}
        aria-label="Alur dokumen Desember dibanding November"
        className="mx-auto max-w-2xl"
      />
    </ConfigProvider>
  );
}
