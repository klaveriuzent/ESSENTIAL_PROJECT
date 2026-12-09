/**
 * title: Atur tampilan chat
 * title.en: Style the chat
 * description: classNames dan styles mengatur bagian chat (bubble, day, editor, ...). messageRender menggambar ulang isi gelembung, di sini pesan yang berisi data pesanan tampil sebagai kartu ringkas; avatar, tombol Balas, dan status tetap jalan. showAvatar={false} dan showName untuk tampilan yang lebih rapat.
 * description.en: classNames and styles style the chat's parts (bubble, day, editor, ...). messageRender redraws a bubble's content, here a message carrying order data shows as a small card; the avatar, Reply button and status keep working. showAvatar={false} and showName give a tighter look.
 */
import { useState } from 'react';
import { Chat } from '@/components';
import { ME } from './_data.js';

const t = Date.now();
const rupiah = (n) => `Rp ${n.toLocaleString('id-ID')}`;

const START = [
  { key: 'c1', author: 'Sari Dewi', content: 'Can you confirm this order?', time: t - 9 * 6e4 },
  { key: 'c2', author: 'Sari Dewi', order: { no: 'PO-2026-0153', item: 'Printer toner (12 pcs)', total: 4_860_000 }, time: t - 8 * 6e4 },
  { key: 'c3', author: ME, content: 'Confirmed, thank you.', time: t - 2 * 6e4, status: 'read', replyTo: 'c2' },
];

export default function Demo() {
  const [messages, setMessages] = useState(START);
  return (
    <Chat
      messages={messages}
      currentUser={ME}
      showAvatar={false}
      showName
      onSend={(text, { replyTo }) => setMessages((list) => [...list, { key: `n${Date.now()}`, author: ME, content: text, time: Date.now(), status: 'sent', replyTo }])}
      height={360}
      className="max-w-xl bg-page dark:bg-page-dark"
      classNames={{ bubble: 'rounded-xl shadow-sm', editor: 'bg-surface dark:bg-surface-dark' }}
      messageRender={(msg, { mine }) =>
        msg.order ? (
          <div className="min-w-56">
            <div className="text-xs font-semibold tracking-wide uppercase opacity-70">Purchase order</div>
            <div className="font-semibold">{msg.order.no}</div>
            <div className="text-sm">{msg.order.item}</div>
            <div className={mine ? 'mt-1 font-semibold' : 'mt-1 font-semibold text-primary-strong dark:text-ink-dark'}>{rupiah(msg.order.total)}</div>
          </div>
        ) : (
          <span>{msg.content}</span>
        )
      }
    />
  );
}
