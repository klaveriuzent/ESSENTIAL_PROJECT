/**
 * title: Atur tampilan baris dan aksi
 * title.en: Style the row and its actions
 * description: classNames dan styles mengatur bagian SwipeAction: root, actions (kelompok aksi tiap sisi, dengan data-side), action, action-icon, action-text, dan content. Tiap aksi juga menerima className, style, dan color berupa nama warna tema atau warna CSS apa pun, mis. '#7c3aed'. Seret baris ke kiri atau kanan untuk melihatnya.
 * description.en: classNames and styles style the parts of SwipeAction: root, actions (each side's action group, with data-side), action, action-icon, action-text, and content. Each action also takes className, style, and a color that is a theme color name or any CSS color, e.g. '#7c3aed'. Drag the row left or right to see them.
 */
import { CheckIcon, SwipeAction, XIcon } from '@/components';

const left = [{ key: 'approve', text: 'Setujui', color: 'success', icon: <CheckIcon />, className: 'min-w-24' }];
const right = [
  { key: 'hold', text: 'Tahan', color: '#7c3aed', style: { fontStyle: 'italic' } },
  { key: 'reject', text: 'Tolak', color: 'danger', icon: <XIcon />, className: 'rounded-r-2xl' },
];

export default function Demo() {
  return (
    <div className="mx-auto max-w-sm space-y-3">
      <SwipeAction
        leftActions={left}
        rightActions={right}
        className="rounded-2xl shadow-sm ring-1 ring-line dark:ring-line-dark"
        classNames={{ action: 'text-[13px]', 'action-text': 'tracking-wide uppercase', content: 'px-4 py-3' }}
        styles={{ content: { minHeight: 64 } }}
      >
        <p className="text-sm font-semibold">PR-2026-0138 · Toner printer</p>
        <p className="text-xs text-ink/65 dark:text-ink-dark/65">PT Alfa Jaya · Rp 7.800.000</p>
      </SwipeAction>
      <SwipeAction rightActions={right} classNames={{ root: 'rounded-md border border-line dark:border-line-dark', content: 'bg-page px-4 py-3 dark:bg-white/5' }}>
        <p className="text-sm">PO-2026-0057 · Helm keselamatan × 40</p>
      </SwipeAction>
    </div>
  );
}
