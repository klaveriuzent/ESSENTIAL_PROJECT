/**
 * title: Dasar
 * title.en: Basic
 * description: value berisi teks atau link yang dikodekan (huruf apa pun, UTF-8). Hasilnya SVG, jadi tetap tajam saat dicetak. errorLevel mengatur seberapa rusak kode masih bisa dibaca (L 7%, M 15%, Q 25%, H 30%); makin tinggi, makin rapat kotaknya. color dan bgColor mengubah warna, tetapi tetap pakai warna gelap di atas terang agar mudah dipindai. bordered={false} menghilangkan bingkai dan menambah ruang kosong di tepi.
 * description.en: value holds the text or link to encode (any characters, UTF-8). It is drawn as SVG, so it stays sharp in print. errorLevel sets how much damage it survives (L 7%, M 15%, Q 25%, H 30%); higher means denser. color and bgColor change the colors, but keep dark on light so scanners read it. bordered={false} drops the frame and adds a blank margin instead.
 * control: errorLevel = L | M* | Q | H
 */
import { QRCode } from '@/components';

export default function Demo({ errorLevel = 'M' }) {
  return (
    <div className="flex flex-wrap items-end justify-center gap-8">
      <figure className="flex flex-col items-center gap-2">
        <QRCode value="PO-2026-000123" errorLevel={errorLevel} />
        <figcaption className="text-sm text-ink/60 dark:text-ink-dark/60">PO-2026-000123</figcaption>
      </figure>
      <figure className="flex flex-col items-center gap-2">
        <QRCode value="https://pengadaan.example.com/po/PO-2026-000123" errorLevel={errorLevel} size={120} color="#0a3d91" />
        <figcaption className="text-sm text-ink/60 dark:text-ink-dark/60">Link ke detail PO</figcaption>
      </figure>
      <figure className="flex flex-col items-center gap-2">
        <QRCode value="AST-000781" errorLevel={errorLevel} size={96} bordered={false} />
        <figcaption className="text-sm text-ink/60 dark:text-ink-dark/60">Tanpa bingkai</figcaption>
      </figure>
    </div>
  );
}
