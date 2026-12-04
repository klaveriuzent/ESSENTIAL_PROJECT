/**
 * title: Tarik untuk memuat ulang
 * title.en: Pull to refresh
 * description: Di HP, tarik daftar ke bawah dari posisi paling atas: panah berbalik saat jarak cukup, lepaskan untuk memuat ulang, lalu muncul tanda centang. onRefresh boleh berupa fungsi async; indikator berputar sampai ia selesai. Di desktop tarikan mouse hanya aktif dengan prop mouse (dinyalakan di contoh ini). Pengguna keyboard mendapat tombol Muat ulang saat menekan Tab ke dalam daftar, dan statusnya dibacakan pembaca layar.
 * description.en: On a phone, pull the list down from the very top: the arrow turns once it is far enough, let go to refresh, then a check mark shows. onRefresh may be an async function; the indicator spins until it settles. On desktop a mouse pull only works with the mouse prop (on in this example). Keyboard users get a Refresh button when they Tab into the list, and screen readers announce the state.
 * control: mouse = boolean on
 */
import { useState } from 'react';
import { PullToRefresh, Tag } from '@/components';
import { APPROVALS, Phone, rupiah } from '../swipeaction/_phone.jsx';

const INCOMING = [
  { id: 'PR-2026-004633', vendor: 'PT Baja Prima', item: 'Plat baja 6 mm × 20', amount: 31_500_000, sla: 'baru masuk', urgent: false },
  { id: 'PO-2026-000168', vendor: 'CV Sumber Elektrik', item: 'Kabel NYY 4×16 mm × 200 m', amount: 28_400_000, sla: 'baru masuk', urgent: true },
  { id: 'PR-2026-004640', vendor: 'PT Mitra Stationery', item: 'Kertas A4 80 gsm × 100 rim', amount: 5_200_000, sla: 'baru masuk', urgent: false },
];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default function Demo({ mouse = true }) {
  const [rows, setRows] = useState(APPROVALS.slice(0, 4));
  const [fresh, setFresh] = useState(null);
  const [updated, setUpdated] = useState('09.41');

  const refresh = async () => {
    await wait(1200);
    const next = INCOMING.find((r) => !rows.some((x) => x.id === r.id));
    if (next) {
      setRows((list) => [next, ...list]);
      setFresh(next.id);
    }
    setUpdated(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
  };

  return (
    <Phone title="Persetujuan">
      <PullToRefresh
        onRefresh={refresh}
        mouse={mouse}
        className="h-full"
        locale={{ pull: 'Tarik untuk memuat ulang', release: 'Lepas untuk memuat ulang', refreshing: 'Memuat…', done: 'Sudah terbaru', refresh: 'Muat ulang' }}
      >
        <p className="px-4 pt-3 pb-1 text-xs text-ink/50 dark:text-ink-dark/50">Diperbarui {updated} · tarik ke bawah untuk memuat ulang</p>
        <ul className="divide-y divide-line border-y border-line bg-surface dark:divide-line-dark dark:border-line-dark dark:bg-surface-dark">
          {rows.map((r) => (
            <li key={r.id} className={`flex gap-3 px-4 py-3 transition-colors duration-1000 ${fresh === r.id ? 'bg-primary/[0.07]' : ''}`}>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">{r.id}</span>
                  {fresh === r.id && <Tag color="processing">Baru</Tag>}
                  {r.urgent && <Tag color="error">Mendesak</Tag>}
                </div>
                <p className="truncate text-sm text-ink/70 dark:text-ink-dark/70">{r.item}</p>
                <p className="truncate text-xs text-ink/50 dark:text-ink-dark/50">{r.vendor}</p>
              </div>
              <span className="shrink-0 text-sm font-semibold tabular-nums">{rupiah(r.amount)}</span>
            </li>
          ))}
        </ul>
        <p className="px-4 py-6 text-center text-xs text-ink/40 dark:text-ink-dark/40">Tidak ada dokumen lain</p>
      </PullToRefresh>
    </Phone>
  );
}
