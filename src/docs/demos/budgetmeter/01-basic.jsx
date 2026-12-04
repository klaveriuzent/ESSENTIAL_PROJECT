/**
 * title: Sisa budget saat approval PR
 * title.en: Remaining budget while approving a PR
 * description: Satu bar bertumpuk menunjukkan budget cost center: sudah terpakai (biru), komitmen PO yang masih terbuka (biru muda), PR yang sedang diajukan (kuning bergaris), dan sisanya. Di atas 90% (warnAt) muncul peringatan; bila PR ini membuat budget terlewati, bagian lebihnya merah dan ada garis di batas budget. formatter mengatur format uang.
 * description.en: One stacked bar shows a cost center's budget: spent (blue), committed in open POs (light blue), the PR being requested (striped yellow), and what remains. Above 90% (warnAt) a warning shows; when this PR would pass the budget, the part over is red with a line at the budget limit. formatter sets the money format.
 * control: kondisi = aman | menipis | lewat*
 */
import { BudgetMeter } from '@/components';

const rupiah = (v) => `Rp ${Math.round(v).toLocaleString('id-ID')}`;

const CASES = {
  aman: { actual: 210_000_000, committed: 95_000_000, request: 18_500_000 },
  menipis: { actual: 310_000_000, committed: 118_000_000, request: 24_000_000 },
  lewat: { actual: 342_000_000, committed: 126_000_000, request: 64_750_000 },
};

const LOCALE = {
  budget: 'Budget',
  actual: 'Terpakai',
  committed: 'Komitmen PO',
  request: 'PR ini',
  remaining: 'Sisa',
  over: 'Lewat budget',
  overBy: (a) => `PR ini melewati budget sebesar ${a}`,
  nearLimit: 'Budget hampir habis',
  used: (p) => `${p} terpakai`,
};

export default function Demo({ kondisi = 'lewat' }) {
  return (
    <div className="mx-auto max-w-2xl rounded-lg border border-line bg-surface p-5 dark:border-line-dark dark:bg-surface-dark">
      <BudgetMeter
        title="CC-101-20 · Maintenance Workshop"
        description="Tahun anggaran 2026 · PR-2026-0418 (sparepart excavator)"
        budget={500_000_000}
        {...CASES[kondisi]}
        formatter={rupiah}
        locale={LOCALE}
      />
    </div>
  );
}
