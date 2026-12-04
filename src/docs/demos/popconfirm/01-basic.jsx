/**
 * title: Dasar
 * title.en: Basic
 * description: Konfirmasi singkat langsung di samping tombol, lebih ringan daripada Modal.confirm. onConfirm untuk OK, onCancel untuk Cancel. Bila onConfirm mengembalikan Promise, tombol OK berputar sampai selesai.
 * description.en: A quick confirmation right next to the button, lighter than Modal.confirm. onConfirm for OK, onCancel for Cancel. If onConfirm returns a Promise, the OK button spins until it settles.
 */
import { useState } from 'react';
import { Button, Popconfirm } from '@/components';

export default function Demo() {
  const [log, setLog] = useState('-');

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Popconfirm
        title="Delete this PO?"
        description="PO-2026-0012 will be removed permanently."
        okText="Delete"
        okButtonProps={{ danger: true }}
        onConfirm={() => setLog('deleted')}
        onCancel={() => setLog('cancelled')}
      >
        <Button danger>Delete</Button>
      </Popconfirm>

      <Popconfirm
        title="Send the RFQ to all vendors?"
        okText="Send"
        onConfirm={() => new Promise((resolve) => setTimeout(resolve, 1500)).then(() => setLog('sent'))}
      >
        <Button type="primary">Send (async)</Button>
      </Popconfirm>

      <span className="text-sm text-ink/65 dark:text-ink-dark/65">result: {log}</span>
    </div>
  );
}
