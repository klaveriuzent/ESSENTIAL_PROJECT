/**
 * title: Tumpukan kartu approval
 * title.en: Approval card stack
 * description: Satu dokumen per kartu, ditinjau satu per satu: geser jauh ke kanan untuk menyetujui atau ke kiri untuk menolak, kartu terbang keluar dan kartu berikutnya naik. fullSwipe menjalankan aksi tanpa perlu mengetuk tombol; tombol di bawah kartu memberi cara yang sama tanpa menggeser, dan Batalkan mengembalikan kartu terakhir.
 * description.en: One document per card, reviewed one at a time: swipe far right to approve or left to reject, the card flies out and the next one moves up. fullSwipe runs the action without tapping a button; the buttons under the card do the same without swiping, and Undo brings the last card back.
 */
import { useState } from 'react';
import { Button, CheckIcon, createIcon, SwipeAction, Tag, XIcon } from '@/components';
import { APPROVALS, Phone, rupiah } from './_phone.jsx';

const UndoIcon = createIcon('Undo', [
  ['path', { d: 'M9 14 4 9l5-5' }],
  ['path', { d: 'M4 9h10.5a5.5 5.5 0 0 1 0 11H11' }],
]);

export default function Demo() {
  const [queue, setQueue] = useState(APPROVALS.slice(0, 5));
  const [history, setHistory] = useState([]); // [{ doc, decision }]

  const decide = (decision) => {
    const [doc, ...rest] = queue;
    if (!doc) return;
    setQueue(rest);
    setHistory((h) => [...h, { doc, decision }]);
  };
  const undo = () => {
    const last = history.at(-1);
    if (!last) return;
    setHistory((h) => h.slice(0, -1));
    setQueue((q) => [last.doc, ...q]);
  };

  const approved = history.filter((h) => h.decision === 'approve').length;
  const doc = queue[0];

  return (
    <Phone title="Tinjau PO" action={<span className="text-xs text-white/80">{history.length} / {history.length + queue.length}</span>}>
      <div className="flex h-full flex-col gap-4 p-4">
        <div className="relative min-h-0 flex-1">
          {/* the next cards peek out behind */}
          {queue.slice(1, 3).map((d, i) => (
            <div
              key={d.id}
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-full origin-bottom rounded-2xl border border-line bg-surface shadow-sm transition-transform duration-300 dark:border-line-dark dark:bg-surface-dark"
              style={{ transform: `translateY(${(i + 1) * 10}px) scale(${1 - (i + 1) * 0.04})`, zIndex: -i }}
            />
          ))}
          {doc ? (
            <SwipeAction
              key={doc.id}
              className="h-full rounded-2xl shadow-md"
              leftActions={[{ key: 'approve', text: 'Setujui', color: 'success', icon: <CheckIcon /> }]}
              rightActions={[{ key: 'reject', text: 'Tolak', color: 'danger', icon: <XIcon /> }]}
              onAction={(a) => decide(a.key)}
            >
              <article className="flex h-full min-h-[360px] flex-col gap-3 rounded-2xl border border-line p-5 dark:border-line-dark">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-ink/50 dark:text-ink-dark/50">{doc.plant}</p>
                    <h4 className="text-lg font-semibold">{doc.id}</h4>
                  </div>
                  {doc.urgent ? <Tag color="error">Mendesak</Tag> : <Tag color="processing">Menunggu</Tag>}
                </div>
                <p className="text-2xl font-semibold text-primary tabular-nums dark:text-primary-light">{rupiah(doc.amount)}</p>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
                  <dt className="text-ink/55 dark:text-ink-dark/55">Barang</dt>
                  <dd>{doc.item}</dd>
                  <dt className="text-ink/55 dark:text-ink-dark/55">Vendor</dt>
                  <dd>{doc.vendor}</dd>
                  <dt className="text-ink/55 dark:text-ink-dark/55">Pemohon</dt>
                  <dd>{doc.requester}</dd>
                  <dt className="text-ink/55 dark:text-ink-dark/55">Batas SLA</dt>
                  <dd className={doc.urgent ? 'text-danger dark:text-danger-light' : ''}>{doc.sla}</dd>
                </dl>
                <p className="mt-auto text-center text-xs text-ink/45 dark:text-ink-dark/45">← tolak · geser · setujui →</p>
              </article>
            </SwipeAction>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line text-center dark:border-line-dark">
              <CheckIcon className="size-10 text-success dark:text-success-light" />
              <p className="font-semibold">Semua PO sudah ditinjau</p>
              <p className="text-sm text-ink/55 dark:text-ink-dark/55">
                {approved} disetujui, {history.length - approved} ditolak
              </p>
            </div>
          )}
        </div>
        <div className="flex items-center justify-center gap-3">
          <Button shape="circle" size="large" danger aria-label="Tolak" icon={<XIcon />} disabled={!doc} onClick={() => decide('reject')} />
          <Button shape="circle" aria-label="Batalkan" icon={<UndoIcon />} disabled={!history.length} onClick={undo} />
          <Button shape="circle" size="large" type="primary" aria-label="Setujui" icon={<CheckIcon />} disabled={!doc} onClick={() => decide('approve')} />
        </div>
      </div>
    </Phone>
  );
}
