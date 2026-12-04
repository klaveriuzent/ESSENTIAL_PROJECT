/**
 * title: Dokumen rahasia
 * title.en: Confidential document
 * description: Watermark mengulang teks tipis yang miring di atas isinya. Lapisan ini tidak menghalangi klik maupun seleksi teks, mengikuti mode gelap, dan muncul lagi bila seseorang menghapus atau menyembunyikannya lewat developer tools browser. Dengan array, content menjadi beberapa baris, mis. nama pembaca dan tanggal agar tangkapan layar bisa dilacak.
 * description.en: Watermark repeats a faint, tilted text over its content. The layer does not block clicks or text selection, follows dark mode, and comes back when someone deletes or hides it with the browser's developer tools. With an array, content becomes several lines, e.g. the reader's name and the date so screenshots can be traced.
 * control: content = rahasia | pembaca
 */
import { Tag, Watermark } from '@/components';

const rows = [
  ['Laptop kerja 14", RAM 16 GB', 10, 12_450_000],
  ['Docking station USB-C', 10, 1_850_000],
  ['Monitor 24" IPS', 10, 2_300_000],
];
const rupiah = (v) => `Rp ${v.toLocaleString('id-ID')}`;

export default function Demo({ content = 'rahasia' }) {
  const text = content === 'rahasia' ? 'RAHASIA' : ['Budi Santoso · Purchasing', '04/12/2026 10:15'];

  return (
    <Watermark content={text} font={content === 'rahasia' ? { fontSize: 22, fontWeight: 700 } : { fontSize: 14 }} className="mx-auto max-w-2xl overflow-hidden rounded-lg border border-line bg-surface dark:border-line-dark dark:bg-surface-dark">
      <div className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs tracking-wide text-ink/65 uppercase dark:text-ink-dark/60">Purchase Order</p>
            <h3 className="text-lg font-semibold">PO-2026-000123</h3>
            <p className="text-sm text-ink/65 dark:text-ink-dark/60">PT Sinar Komputindo · 04 Desember 2026</p>
          </div>
          <Tag color="warning">Menunggu approval</Tag>
        </div>
        <table className="mt-5 w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-ink/65 dark:border-line-dark dark:text-ink-dark/60">
              <th className="py-2 font-medium">Barang</th>
              <th className="py-2 text-right font-medium">Qty</th>
              <th className="py-2 text-right font-medium">Harga</th>
              <th className="py-2 text-right font-medium">Jumlah</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, qty, price]) => (
              <tr key={name} className="border-b border-line dark:border-line-dark">
                <td className="py-2">{name}</td>
                <td className="py-2 text-right">{qty}</td>
                <td className="py-2 text-right">{rupiah(price)}</td>
                <td className="py-2 text-right">{rupiah(qty * price)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={3} className="pt-3 text-right font-medium">
                Total
              </td>
              <td className="pt-3 text-right font-semibold">{rupiah(rows.reduce((s, [, q, p]) => s + q * p, 0))}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Watermark>
  );
}
