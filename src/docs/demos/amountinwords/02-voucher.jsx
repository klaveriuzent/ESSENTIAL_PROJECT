/**
 * title: Bukti pembayaran
 * title.en: Payment voucher
 * description: Teks huruf besar dengan akhiran "saja", seperti yang biasa dicetak di kuitansi dan bukti pengeluaran kas. capitalize="upper" dan suffix="saja"; label={false} menyembunyikan label karena judul kolom sudah ada.
 * description.en: Upper-case words ending in "saja" (only), as usually printed on receipts and cash vouchers. capitalize="upper" and suffix="saja"; label={false} hides the label because the field already has a heading.
 */
import { AmountInWords } from '@/components';

export default function Demo() {
  return (
    <div className="max-w-xl rounded-lg border border-line p-4 text-sm dark:border-line-dark">
      <div className="mb-3 flex justify-between gap-4">
        <div>
          <div className="text-xs text-ink/65 dark:text-ink-dark/65">Dibayarkan kepada</div>
          <div className="font-semibold">PT Alfa Komputer</div>
        </div>
        <div className="text-right">
          <div className="text-xs text-ink/65 dark:text-ink-dark/65">No. bukti</div>
          <div className="font-semibold">BKK-2026-0312</div>
        </div>
      </div>
      <div className="text-xs text-ink/65 dark:text-ink-dark/65">Uang sejumlah</div>
      <div className="rounded-md bg-ink/5 px-3 py-2 dark:bg-ink-dark/10">
        <AmountInWords value={18_315_000} lang="id" capitalize="upper" suffix="saja" label={false} className="font-medium" />
      </div>
      <div className="mt-3 text-right text-base font-semibold tabular-nums">Rp 18.315.000</div>
    </div>
  );
}
