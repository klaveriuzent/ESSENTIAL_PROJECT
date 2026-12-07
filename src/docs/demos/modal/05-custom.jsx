/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian di dalam modal (root = panel dialog, mask, wrapper, header, title, close, body, footer). Class Anda menang atas class bawaan untuk properti yang sama. footer bisa berupa fungsi yang menerima tombol bawaan (OkBtn, CancelBtn) sehingga tombol bisa ditata ulang atau ditambah, dan closeIcon mengganti ikon ×.
 * description.en: classNames and styles style the parts inside the modal (root = the dialog panel, mask, wrapper, header, title, close, body, footer). Your classes win over the built-in ones for the same property. footer can be a function that gets the built-in buttons (OkBtn, CancelBtn) so you can rearrange them or add more, and closeIcon replaces the × icon.
 */
import { useState } from 'react';
import { Button, Modal } from '@/components';

export default function Demo() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>Open styled modal</Button>
      <Modal
        open={open}
        title="Approve PR-0012"
        okText="Approve"
        onOk={close}
        onCancel={close}
        closeIcon={<span className="text-xs font-medium">Esc</span>}
        className="rounded-xl"
        classNames={{
          mask: 'bg-primary/30 backdrop-blur-sm',
          header: 'bg-primary text-white border-transparent rounded-t-xl',
          close: 'text-white hover:bg-white/15 hover:text-white',
          body: 'text-base',
          footer: 'justify-between rounded-b-xl',
        }}
        styles={{ title: { letterSpacing: '0.02em' } }}
        footer={(_, { OkBtn, CancelBtn }) => (
          <>
            <Button type="link" onClick={close}>
              View history
            </Button>
            <span className="flex gap-2">
              <CancelBtn />
              <OkBtn />
            </span>
          </>
        )}
      >
        Office chairs for PT Alfa Jaya, total Rp 12.500.000.
      </Modal>
    </>
  );
}
