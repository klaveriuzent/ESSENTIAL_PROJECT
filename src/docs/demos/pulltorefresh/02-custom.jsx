/**
 * title: Atur tampilan area tarik
 * title.en: Style the pull area
 * description: classNames dan styles mengatur bagian PullToRefresh: root (area gulir), refresh (tombol Muat ulang untuk keyboard), indicator (tempat indikator), dan content (isi yang ikut turun). Prop indicator tetap bisa menggambar indikatornya sendiri dari status dan jarak tarikan. Tarik daftar ke bawah dengan mouse untuk mencoba.
 * description.en: classNames and styles style the parts of PullToRefresh: root (the scroll area), refresh (the keyboard Refresh button), indicator (where the indicator sits), and content (what moves down). The indicator prop still draws your own indicator from the state and the pull distance. Drag the list down with the mouse to try it.
 */
import { useState } from 'react';
import { PullToRefresh } from '@/components';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const LABELS = { pull: 'Tarik terus…', release: 'Lepaskan!', refreshing: 'Memuat…', done: 'Selesai' };

export default function Demo() {
  const [count, setCount] = useState(3);
  return (
    <PullToRefresh
      mouse
      height={260}
      onRefresh={async () => {
        await wait(900);
        setCount((c) => c + 1);
      }}
      indicator={(state, { progress }) => (
        <span className="rounded-full bg-primary px-3 py-1 text-xs font-medium text-white" style={{ opacity: 0.5 + progress / 2 }}>
          {LABELS[state]}
        </span>
      )}
      className="mx-auto max-w-sm rounded-xl border border-line dark:border-line-dark"
      classNames={{ indicator: 'bg-primary/5', content: 'p-3', refresh: 'focus:bg-success' }}
    >
      <ul className="space-y-2">
        {Array.from({ length: count }, (_, i) => (
          <li key={i} className="rounded-md bg-page px-3 py-2 text-sm dark:bg-white/5">
            PR-2026-{String(140 + i).padStart(4, '0')} · Kursi kantor
          </li>
        ))}
      </ul>
    </PullToRefresh>
  );
}
