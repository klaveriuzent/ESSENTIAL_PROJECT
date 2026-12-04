/**
 * title: Dasar
 * title.en: Basic
 * description: Barcode membuat kode Code 128 yang dibaca semua pemindai gudang. value boleh berisi huruf, angka, spasi, dan tanda baca biasa; deretan angka otomatis dipadatkan dua per simbol sehingga kode tetap pendek. height dan barWidth mengatur ukuran, showText={false} menyembunyikan teks di bawahnya. Hasilnya SVG, menyusut mengikuti lebar wadah.
 * description.en: Barcode makes a Code 128 barcode that every warehouse scanner reads. value may hold letters, digits, spaces and common punctuation; runs of digits are packed two per symbol automatically so the code stays short. height and barWidth set the size, showText={false} hides the text under it. It is drawn as SVG and shrinks to fit its container.
 * control: showText = boolean on
 */
import { Barcode } from '@/components';

export default function Demo({ showText = true }) {
  return (
    <div className="flex flex-col items-center gap-6">
      <figure className="flex flex-col items-center gap-1">
        <Barcode value="GR-2026-00157" showText={showText} />
        <figcaption className="text-sm text-ink/65 dark:text-ink-dark/60">Nomor Good Receive</figcaption>
      </figure>
      <div className="flex flex-wrap items-end justify-center gap-8">
        <figure className="flex flex-col items-center gap-1">
          <Barcode value="MAT-100231" height={44} barWidth={1.5} fontSize={12} showText={showText} />
          <figcaption className="text-sm text-ink/65 dark:text-ink-dark/60">Kode material</figcaption>
        </figure>
        <figure className="flex flex-col items-center gap-1">
          <Barcode value="8991002101234" height={44} barWidth={1.5} fontSize={12} showText={showText} />
          <figcaption className="text-sm text-ink/65 dark:text-ink-dark/60">Hanya angka (lebih padat)</figcaption>
        </figure>
      </div>
    </div>
  );
}
