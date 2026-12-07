/**
 * title: Warna dan bagian sendiri
 * title.en: Own colors and parts
 * description: colors memberi warna sendiri per bagian bar (terpakai, komitmen, permintaan ini), di bar dan legendanya sekaligus: warna tema atau warna CSS. classNames dan styles mengatur bagian lain (bar, segment, alert, legend, legend-item, value, ...). warnAt mengatur kapan bar dianggap mendekati batas.
 * description.en: colors gives each bar segment (spent, committed, this request) its own color, in the bar and its legend at once: a theme color or CSS color. classNames and styles style the other parts (bar, segment, alert, legend, legend-item, value, ...). warnAt sets when the bar counts as near the limit.
 */
import { BudgetMeter } from '@/components';

export default function Demo() {
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <BudgetMeter
        title="CC-210 Gudang"
        description="Anggaran perlengkapan Q4"
        budget={50000000}
        actual={21000000}
        committed={12000000}
        request={9000000}
        warnAt={0.8}
        colors={{ actual: 'success', committed: '#86efac', request: 'info' }}
        classNames={{ bar: 'h-4', legend: 'sm:grid-cols-2' }}
      />
      <BudgetMeter
        title="CC-305 Kantor"
        description="Alat tulis dan toner"
        budget={8000000}
        actual={5200000}
        committed={1800000}
        request={2400000}
        classNames={{ bar: 'h-2 rounded-none', segment: 'rounded-none', title: 'text-lg', value: 'font-semibold' }}
        styles={{ alert: { fontSize: 12 } }}
      />
    </div>
  );
}
