/**
 * title: Atur tampilan komentar
 * title.en: Style the comments
 * description: classNames dan styles mengatur bagian diskusi (comment, avatar, author, body, actions, editor, ...). commentRender menggambar ulang isi komentar, di sini sebagai gelembung chat; avatar, tombol Reply, dan balasan tetap ada dan tetap jalan.
 * description.en: classNames and styles style the thread's parts (comment, avatar, author, body, actions, editor, ...). commentRender redraws a comment's content, here as a chat bubble; the avatar, Reply button and replies stay and keep working.
 */
import { useState } from 'react';
import { CommentThread } from '@/components';

const h = 36e5;
const now = Date.now();
const start = [
  { key: 'c1', author: 'Rina Wati', content: 'Harga office chairs dari PT Alfa Jaya naik 8%. Ada pembanding?', time: now - 5 * h, replies: [{ key: 'c1r1', author: 'Budi Santoso', content: 'Sudah minta penawaran ke CV Beta Mandiri.', time: now - 4 * h }] },
  { key: 'c2', author: 'Andi Pratama', content: 'Printer toner bisa ikut PO yang sama.', time: now - 2 * h },
];

export default function Demo() {
  const [items, setItems] = useState(start);
  const onSubmit = (text, { replyTo }) => {
    const item = { key: `n${Date.now()}`, author: 'Admin Demo', content: text, time: Date.now() };
    setItems((list) => (replyTo ? list.map((it) => (it.key === replyTo ? { ...it, replies: [...(it.replies ?? []), item] } : it)) : [...list, item]));
  };
  return (
    <CommentThread
      items={items}
      onSubmit={onSubmit}
      currentUser="Admin Demo"
      classNames={{ comment: 'py-1.5', actions: 'mt-0.5', editor: 'mt-2' }}
      commentRender={(it, { depth }) => (
        <div className={depth ? 'rounded-lg bg-black/[0.03] px-3 py-1.5 dark:bg-white/5' : 'rounded-lg bg-primary/[0.06] px-3 py-2'}>
          <div className="text-xs font-semibold">{typeof it.author === 'string' ? it.author : it.author?.name}</div>
          <div className="text-sm">{it.content}</div>
        </div>
      )}
    />
  );
}
