/**
 * title: Papan status purchase request
 * title.en: Purchase request status board
 * description: Seret kartu ke kolom lain atau ke urutan lain (mouse, jari, atau pena). Dengan keyboard: fokus pada kartu, Spasi mengangkatnya, panah memindahkannya, Spasi lagi menaruhnya, Escape membatalkan; bila ada onItemClick, Enter membuka kartu. onChange menerima array baru beserta { item, from, to, index }. canMove bisa menolak perpindahan, di sini PR dari Draft tidak boleh langsung ke Ordered. limit membuat jumlah kolom memerah bila terlewati, columnExtra menaruh total di judul kolom, dan itemRender mengatur isi kartu.
 * description.en: Drag a card to another column or another place (mouse, finger, or pen). With the keyboard: focus a card, Space picks it up, the arrows move it, Space again drops it, Escape cancels; with onItemClick, Enter opens the card. onChange receives the new array plus { item, from, to, index }. canMove can refuse a move; here a request cannot jump from Draft straight to Ordered. limit turns a column's count red when it is exceeded, columnExtra puts a total in the column title, and itemRender sets the card content.
 */
import { useState } from 'react';
import { Avatar, KanbanBoard, Tag, message } from '@/components';

const rupiah = (n) => `Rp ${n.toLocaleString('id-ID')}`;

const columns = [
  { key: 'draft', title: 'Draft', color: 'secondary' },
  { key: 'submitted', title: 'Submitted', color: 'warning' },
  { key: 'approved', title: 'Approved', color: 'success' },
  { key: 'ordered', title: 'Ordered', color: 'primary', limit: 3 },
];

const initial = [
  { key: 'PR-0042', column: 'submitted', title: 'Safety helmets for line 2', amount: 1850000, requester: 'Rina Wati', urgent: true },
  { key: 'PR-0043', column: 'draft', title: 'Office paper A4 (20 reams)', amount: 1040000, requester: 'Budi Santoso' },
  { key: 'PR-0044', column: 'approved', title: 'Hydraulic oil 68, 2 drums', amount: 8400000, requester: 'Andi Pratama' },
  { key: 'PR-0045', column: 'submitted', title: 'Printer toner, finance', amount: 950000, requester: 'Sari Dewi' },
  { key: 'PR-0046', column: 'ordered', title: 'Cable tray 2 m (25 pcs)', amount: 7750000, requester: 'Andi Pratama' },
  { key: 'PR-0047', column: 'ordered', title: 'Work gloves (80 pairs)', amount: 3600000, requester: 'Rina Wati' },
  { key: 'PR-0048', column: 'draft', title: 'Laptop for new hire', amount: 14500000, requester: 'Sari Dewi', urgent: true },
];

export default function Demo() {
  const [items, setItems] = useState(initial);

  return (
    <KanbanBoard
      columns={columns}
      items={items}
      onChange={(next, { item, from, to }) => {
        setItems(next);
        if (from !== to) message.success(`${item.key} moved to ${columns.find((c) => c.key === to).title}`);
      }}
      canMove={(item, from, to) => {
        if (from === 'draft' && to === 'ordered') {
          message.warning('A draft has to be approved before it can be ordered');
          return false;
        }
        return true;
      }}
      columnExtra={(col, list) => rupiah(list.reduce((sum, it) => sum + it.amount, 0))}
      itemRender={(it) => (
        <>
          <div className="flex items-center justify-between gap-2 text-xs text-ink/65 dark:text-ink-dark/65">
            <span className="font-medium">{it.key}</span>
            {it.urgent && (
              <Tag color="error" variant="dot">
                Urgent
              </Tag>
            )}
          </div>
          <div className="mt-1 font-medium">{it.title}</div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5 text-xs text-ink/65 dark:text-ink-dark/65">
              <Avatar size={20} variant="gradient" seed={it.requester}>
                {it.requester
                  .split(' ')
                  .map((w) => w[0])
                  .join('')}
              </Avatar>
              <span className="truncate">{it.requester}</span>
            </span>
            <span className="text-xs font-semibold tabular-nums">{rupiah(it.amount)}</span>
          </div>
        </>
      )}
    />
  );
}
