/**
 * title: Dari PR sampai diterima
 * title.en: From request to receipt
 * description: Setiap baris adalah satu aliran { source, target, value }. Pita yang tebalnya mengikuti jumlah memperlihatkan berapa PR menjadi PO, berapa yang ditolak atau batal, dan berapa barang yang akhirnya diterima. Arahkan kursor ke pita atau simpul, atau fokuskan grafik lalu tekan tombol panah untuk menelusuri setiap aliran.
 * description.en: Each row is one flow { source, target, value }. Bands as thick as the amount show how many requests became orders, how many were rejected or cancelled, and how many goods were finally received. Hover a band or a node, or focus the chart and press the arrow keys to walk through the flows.
 * control: nodeAlign = justify* | left
 */
import { Sankey } from '@/components';

const data = [
  { source: 'PR masuk', target: 'PR disetujui', value: 412 },
  { source: 'PR masuk', target: 'PR ditolak', value: 58 },
  { source: 'PR disetujui', target: 'PO terbit', value: 380 },
  { source: 'PR disetujui', target: 'Dibatalkan', value: 32 },
  { source: 'PO terbit', target: 'Diterima penuh', value: 301 },
  { source: 'PO terbit', target: 'Diterima sebagian', value: 54 },
  { source: 'PO terbit', target: 'Belum dikirim', value: 25 },
];

export default function Demo({ nodeAlign = 'justify' }) {
  return <Sankey data={data} nodeAlign={nodeAlign} meta={{ value: { alias: 'Dokumen' } }} aria-label="Alur PR sampai penerimaan barang" />;
}
