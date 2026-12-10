/**
 * title: Warna
 * title.en: Colors
 * description: color menerima nama tema (primary, success, danger, warning, info, secondary), nama preset (blue, cyan, green, gold, orange, volcano, red, magenta, purple, ...), atau warna CSS biasa. Untuk warna CSS, warna teks dipilih otomatis (gelap atau putih). Nilai yang bukan warna, mis. url(), diabaikan dan pita kembali ke primary.
 * description.en: color takes a theme name (primary, success, danger, warning, info, secondary), a preset name (blue, cyan, green, gold, orange, volcano, red, magenta, purple, ...), or a plain CSS color. For a CSS color the text color is picked for you (dark or white). Values that are not colors, e.g. url(), are ignored and the ribbon falls back to primary.
 */
import { Badge, Card } from '@/components';

const ribbons = [
  ['danger', 'Mendesak'],
  ['warning', 'Menunggu'],
  ['cyan', 'Dikirim'],
  ['purple', 'Kontrak'],
  ['gold', 'Unggulan'],
  ['#0f766e', 'Hijau toska'],
];

export default function Demo() {
  return (
    <div className="grid gap-6 sm:grid-cols-3">
      {ribbons.map(([color, text], i) => (
        <Badge.Ribbon key={color} text={text} color={color}>
          <Card size="small" title={color}>
            PO-2026-000{i + 1}
          </Card>
        </Badge.Ribbon>
      ))}
    </div>
  );
}
