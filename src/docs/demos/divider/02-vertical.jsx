/**
 * title: Garis tegak
 * title.en: Vertical line
 * description: type="vertical" (atau vertical) membuat garis tegak pendek setinggi teks di antara item sebaris, mis. tautan aksi di baris tabel atau toolbar. Divider juga cocok sebagai split pada Space.
 * description.en: type="vertical" (or vertical) makes a short vertical line, as tall as the text, between inline items such as action links in a table row or a toolbar. A Divider also works as the split of a Space.
 */
import { Button, Divider, Space } from '@/components';

export default function Demo() {
  return (
    <div className="space-y-4 text-sm">
      <div>
        <a href="#edit" className="text-primary dark:text-primary-light">Ubah</a>
        <Divider type="vertical" />
        <a href="#copy" className="text-primary dark:text-primary-light">Salin</a>
        <Divider type="vertical" />
        <a href="#history" className="text-primary dark:text-primary-light">Riwayat</a>
      </div>
      <Space split={<Divider vertical />}>
        <Button type="link">Setujui</Button>
        <Button type="link">Revisi</Button>
        <Button type="link" danger>Tolak</Button>
      </Space>
    </div>
  );
}
