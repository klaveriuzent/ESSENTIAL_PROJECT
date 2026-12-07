/**
 * title: Atur tampilan baris
 * title.en: Custom rows
 * description: classNames dan styles mengatur bagian ringkasan (box, list, row, label, value, total, note, words). Baris total dan jumlah dibayar bertanda total dan juga ikut class row. rowRender menggambar isi satu baris sendiri; hitungan pajak tetap sama.
 * description.en: classNames and styles style the summary parts (box, list, row, label, value, total, note, words). The total and amount-payable rows are marked total and also take the row class. rowRender draws the content of one row yourself; the tax math stays the same.
 */
import { TaxSummary } from '@/components';

export default function Demo() {
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <TaxSummary
        subtotal={12500000}
        pph="23"
        inWords
        wordsProps={{ lang: 'id' }}
        classNames={{ box: 'max-w-none rounded-lg bg-page p-4 dark:bg-page-dark', total: 'text-primary-strong dark:text-primary-light', words: 'text-left' }}
      />
      <TaxSummary
        subtotal={12500000}
        discount={0.05}
        discountType="percent"
        rowRender={(row, { label, amount }) => (
          <>
            <dt className="flex items-center gap-2">
              <span className={row.strong ? 'size-2 rounded-full bg-primary' : 'size-2 rounded-full bg-line dark:bg-line-dark'} aria-hidden="true" />
              {label}
            </dt>
            <dd className="tabular-nums">{amount}</dd>
          </>
        )}
      />
    </div>
  );
}
