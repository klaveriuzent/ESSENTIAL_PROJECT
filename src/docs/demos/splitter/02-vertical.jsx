/**
 * title: Vertikal & bersarang
 * title.en: Vertical & nested
 * description: layout="vertical" menumpuk panel atas-bawah. Splitter bisa ditaruh di dalam panel Splitter lain untuk tata letak tiga bagian: di sini daftar PO di kiri, detail di kanan atas, dan riwayat di kanan bawah yang bisa dilipat.
 * description.en: layout="vertical" stacks the panels top to bottom. A Splitter can sit inside another Splitter's panel for a three-part layout: here the PO list on the left, the details top right, and a foldable history bottom right.
 */
import { Splitter } from '@/components';

const box = 'flex h-full flex-col p-4 text-sm';
const label = 'text-xs font-medium tracking-wide text-ink/65 uppercase dark:text-ink-dark/65';

export default function Demo() {
  return (
    <Splitter className="mx-auto h-96 max-w-3xl rounded-lg border border-line bg-surface dark:border-line-dark dark:bg-surface-dark">
      <Splitter.Panel defaultSize={220} min={160}>
        <div className={box}>
          <span className={label}>Purchase Order</span>
          <ul className="mt-2 grid gap-1.5">
            {['PO-2026-1187', 'PO-2026-1188', 'PO-2026-1189', 'PO-2026-1190'].map((no, i) => (
              <li key={no} className={`rounded-md px-2.5 py-1.5 ${i === 0 ? 'bg-primary/10 font-medium text-primary-strong dark:text-primary-light' : ''}`}>
                {no}
              </li>
            ))}
          </ul>
        </div>
      </Splitter.Panel>
      <Splitter.Panel>
        <Splitter layout="vertical">
          <Splitter.Panel min={120}>
            <div className={box}>
              <span className={label}>Detail</span>
              <p className="mt-2 font-semibold">PO-2026-1187 · PT Alfa Komputer</p>
              <p className="mt-1 text-ink/70 dark:text-ink-dark/70">12 unit laptop kerja 14", total Rp 146.400.000. Kirim ke gudang Bekasi paling lambat 22 Januari 2027.</p>
            </div>
          </Splitter.Panel>
          <Splitter.Panel defaultSize="40%" min={80} collapsible>
            <div className={box}>
              <span className={label}>Riwayat</span>
              <ul className="mt-2 grid gap-1 text-ink/70 dark:text-ink-dark/70">
                <li>04 Des 10.12 · Revisi 2 dikirim ke vendor</li>
                <li>03 Des 16.40 · Disetujui Manager IT</li>
                <li>02 Des 09.05 · PO dibuat dari PR-2026-0311</li>
              </ul>
            </div>
          </Splitter.Panel>
        </Splitter>
      </Splitter.Panel>
    </Splitter>
  );
}
