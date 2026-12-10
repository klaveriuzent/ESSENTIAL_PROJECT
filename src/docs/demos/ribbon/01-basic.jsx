/**
 * title: Dasar
 * title.en: Basic
 * description: Badge.Ribbon (atau Ribbon) memasang label di pojok kanan atas kartu, menjorok sedikit keluar dengan lipatan kecil di bawahnya. Cocok untuk "Baru", "Promo", nomor versi, atau status. placement="start" memindahkannya ke pojok kiri. Teks pita dibuat cukup kontras untuk setiap warna preset.
 * description.en: Badge.Ribbon (or Ribbon) puts a label on the top right corner of a card, sticking out a little with a small fold under it. Good for "New", "Promo", a version number, or a status. placement="start" moves it to the left corner. The ribbon text keeps enough contrast for every preset color.
 * control: placement = end* | start
 */
import { Badge, Card } from '@/components';

export default function Demo({ placement = 'end' }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <Badge.Ribbon text="Baru" placement={placement}>
        <Card title="Portal Pengadaan">Ajukan permintaan barang dan pantau persetujuannya di satu tempat.</Card>
      </Badge.Ribbon>
      <Badge.Ribbon text="v0.6.0" color="success" placement={placement}>
        <Card title="Rilis berikutnya">Komponen Background, CodeBlock, Anchor, dan Ribbon.</Card>
      </Badge.Ribbon>
    </div>
  );
}
