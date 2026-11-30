/**
 * title: Proses async dan footer kustom
 * title.en: Async process and custom footer
 * description: confirmLoading memutar tombol OK selama proses berjalan. footer bisa diganti isi sendiri, atau footer={null} untuk menyembunyikannya. centered menaruh modal di tengah layar, width mengatur lebarnya.
 * description.en: confirmLoading spins the OK button while a process runs. footer can be replaced with your own content, or footer={null} to hide it. centered puts the modal in the middle of the screen, width sets its width.
 */
import { useState } from 'react';
import { Button, Modal } from '@/components';

export default function Demo() {
  const [open, setOpen] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setOpen(null);
    }, 1500);
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => setOpen('async')}>Async OK</Button>
      <Button onClick={() => setOpen('footer')}>Custom footer</Button>
      <Button onClick={() => setOpen('none')}>No footer, centered</Button>

      <Modal title="Send to vendor" open={open === 'async'} confirmLoading={loading} okText="Send" onOk={submit} onCancel={() => setOpen(null)}>
        The RFQ will be emailed to 3 vendors. The OK button shows a spinner for 1.5 seconds.
      </Modal>

      <Modal
        title="Unsaved changes"
        open={open === 'footer'}
        onCancel={() => setOpen(null)}
        footer={
          <>
            <Button type="text" danger onClick={() => setOpen(null)}>
              Discard
            </Button>
            <Button onClick={() => setOpen(null)}>Keep editing</Button>
            <Button type="primary" onClick={() => setOpen(null)}>
              Save draft
            </Button>
          </>
        }
      >
        You have unsaved changes in this purchase request.
      </Modal>

      <Modal title="Information" open={open === 'none'} footer={null} centered width={400} onCancel={() => setOpen(null)}>
        This modal has no footer. Close it with ×, Esc, or a click outside.
      </Modal>
    </div>
  );
}
