/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian kartu (header, ring, name, grade, criterion, bar, fill, value, history, ...) dan bagian tabel perbandingan (row, cell, best, grade, header-cell, ...) tanpa menyalin komponennya.
 * description.en: classNames and styles style the card parts (header, ring, name, grade, criterion, bar, fill, value, history, ...) and the compare table parts (row, cell, best, grade, header-cell, ...) without copying the component.
 */
import { VendorScorecard } from '@/components';
import { CRITERIA, VENDORS } from './_data.js';

export default function Demo() {
  return (
    <div className="grid gap-6">
      <VendorScorecard
        vendor={VENDORS[0]}
        criteria={CRITERIA}
        className="rounded-xl"
        classNames={{ name: 'text-lg', grade: 'rounded-full', bar: 'h-3', fill: 'bg-success' }}
        styles={{ criterion: { paddingBlock: 2 } }}
      />
      <VendorScorecard.Compare vendors={VENDORS} criteria={CRITERIA} classNames={{ 'header-cell': 'text-xs uppercase', cell: 'py-3', best: 'bg-primary/10 text-primary-strong dark:text-primary-light' }} />
    </div>
  );
}
