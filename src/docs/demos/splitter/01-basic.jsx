/**
 * title: Daftar & detail
 * title.en: List & detail
 * description: Splitter membagi area menjadi panel dengan pembatas yang bisa diseret. Splitter.Panel menerima defaultSize (px atau %), min, dan max. Pembatas juga bisa difokus lalu digeser dengan panah (Shift = langkah besar), Home/End ke batas; klik dua kali mengembalikan ukuran awal. collapsible menambah tombol lipat di pembatas (muncul saat disorot; Enter juga melipat). onResize memberi ukuran tiap panel dalam px.
 * description.en: Splitter divides an area into panels with dividers you can drag. Splitter.Panel takes defaultSize (px or %), min, and max. A divider can also be focused and moved with the arrows (Shift = bigger steps), Home / End to the limits; a double-click restores the starting sizes. collapsible adds a fold button on the divider (shown on hover; Enter folds too). onResize reports each panel's size in px.
 */
import { useState } from 'react';
import { Splitter, Tag } from '@/components';

const PRS = [
  { no: 'PR-2026-0311', item: 'Laptop kerja 14"', qty: 10, status: 'Menunggu approval', color: 'warning' },
  { no: 'PR-2026-0312', item: 'Helm safety kelas E', qty: 120, status: 'Disetujui', color: 'success' },
  { no: 'PR-2026-0313', item: 'Printer laser A4', qty: 3, status: 'Draf', color: 'default' },
  { no: 'PR-2026-0314', item: 'Paket ATK kantor', qty: 40, status: 'Ditolak', color: 'error' },
];

export default function Demo() {
  const [active, setActive] = useState(PRS[0]);
  const [sizes, setSizes] = useState(null);

  return (
    <div className="mx-auto grid max-w-3xl gap-2">
      <Splitter onResize={setSizes} className="h-80 rounded-lg border border-line bg-surface dark:border-line-dark dark:bg-surface-dark">
        <Splitter.Panel defaultSize="38%" min={200} max="60%" collapsible>
          <ul className="divide-y divide-line dark:divide-line-dark">
            {PRS.map((pr) => (
              <li key={pr.no}>
                <button
                  type="button"
                  onClick={() => setActive(pr)}
                  className={`block w-full cursor-pointer px-4 py-3 text-left transition-colors ${pr.no === active.no ? 'bg-primary/10' : 'hover:bg-black/[0.03] dark:hover:bg-white/5'}`}
                >
                  <span className="block text-sm font-medium">{pr.no}</span>
                  <span className="block truncate text-xs text-ink/65 dark:text-ink-dark/60">{pr.item}</span>
                </button>
              </li>
            ))}
          </ul>
        </Splitter.Panel>
        <Splitter.Panel min={260}>
          <div className="p-5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-semibold">{active.no}</h3>
              <Tag color={active.color}>{active.status}</Tag>
            </div>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-ink/65 dark:text-ink-dark/60">Barang</dt>
              <dd>{active.item}</dd>
              <dt className="text-ink/65 dark:text-ink-dark/60">Qty</dt>
              <dd>{active.qty} unit</dd>
              <dt className="text-ink/65 dark:text-ink-dark/60">Pemohon</dt>
              <dd>Rina Wulandari · Divisi IT</dd>
              <dt className="text-ink/65 dark:text-ink-dark/60">Dibutuhkan</dt>
              <dd>15 Januari 2027</dd>
            </dl>
          </div>
        </Splitter.Panel>
      </Splitter>
      <p className="text-xs text-ink/65 dark:text-ink-dark/60">{sizes ? `Ukuran panel: ${sizes.map((s) => `${Math.round(s)}px`).join(' · ')}` : 'Seret pembatas untuk melihat ukurannya.'}</p>
    </div>
  );
}
