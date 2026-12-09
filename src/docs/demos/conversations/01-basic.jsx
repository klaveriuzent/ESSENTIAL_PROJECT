/**
 * title: Daftar percakapan
 * title.en: Conversation list
 * description: Tiap baris menampilkan avatar (inisial dari judul, atau URL gambar di avatar), judul, pesan terakhir, dan waktu: jam untuk hari ini, "Kemarin", nama hari dalam seminggu terakhir, atau tanggal. unread memberi angka dan judul tebal; muted membuat angkanya abu-abu; pinned menaruhnya di atas; online memberi titik hijau. Panah atas/bawah, Home, dan End berpindah baris.
 * description.en: Each row shows an avatar (initials of the title, or an image URL in avatar), the title, the last message and the time: the clock time today, "Yesterday", a day name within the last week, or a date. unread adds a counter and a bold title; muted greys the counter; pinned puts it on top; online adds a green dot. Arrow up/down, Home and End move between rows.
 * control: showSearch = boolean on
 */
import { useState } from 'react';
import { Conversations, message } from '@/components';

const m = 6e4;
const h = 36e5;
const t = Date.now();

const items = [
  { key: 1, title: 'Rina Wati', description: 'Could the delivery be split into two batches?', time: t - 12 * m, unread: 2, online: true },
  { key: 2, title: 'Warehouse team', description: 'Sari: Rack B has 3 cartons short.', time: t - 40 * m, unread: 5, muted: true },
  { key: 3, title: 'PR-2026-0012', description: 'You: Yes, it is under IT equipment.', time: t - 29 * h, pinned: true },
  { key: 4, title: 'Budi Santoso', description: 'First batch on Monday works for us.', time: t - 3 * 24 * h, online: true },
  { key: 5, title: 'IT Helpdesk', description: 'Your ticket #4471 has been resolved.', time: t - 12 * 24 * h },
  { key: 6, title: 'Archived vendor', description: 'This chat is read-only.', time: t - 90 * 24 * h, disabled: true },
];

export default function Demo({ showSearch = true }) {
  const [active, setActive] = useState(1);
  return (
    <Conversations
      items={items}
      activeKey={active}
      onActiveChange={(key, item) => {
        setActive(key);
        message.info(`Opened ${item.title}`);
      }}
      showSearch={showSearch}
      className="max-w-sm rounded-lg border border-line p-2 dark:border-line-dark"
    />
  );
}
