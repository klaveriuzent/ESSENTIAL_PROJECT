/**
 * title: Dasar
 * title.en: Basic
 * description: open mengatur tampil/tidaknya. onOk untuk tombol OK, onCancel untuk tombol Cancel, tombol ×, klik di luar, dan Esc. okText/cancelText mengganti teks tombol.
 * description.en: open controls visibility. onOk handles the OK button; onCancel handles Cancel, the × button, clicking outside, and Esc. okText/cancelText change the button texts.
 */
import { useState } from 'react';
import { Button, Modal } from '@/components';

export default function Demo() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button type="primary" onClick={() => setOpen(true)}>
        Open Modal
      </Button>
      <Modal title="Purchase Order PO-2026-0012" open={open} okText="Approve" onOk={() => setOpen(false)} onCancel={() => setOpen(false)}>
        <p>Vendor: PT Sinar Jaya</p>
        <p>Amount: Rp 57.800.000</p>
        <p>Approve this purchase order?</p>
      </Modal>
    </>
  );
}
