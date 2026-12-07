/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian di dalam drawer (root = panel drawer, mask, header, close, title, extra, body, footer). Class Anda menang atas class bawaan untuk properti yang sama, misalnya p-0 menggantikan padding isi. closeIcon mengganti ikon ×, atau closeIcon={false} untuk menyembunyikan tombolnya.
 * description.en: classNames and styles style the parts inside the drawer (root = the drawer panel, mask, header, close, title, extra, body, footer). Your classes win over the built-in ones for the same property, e.g. p-0 replaces the body padding. closeIcon replaces the × icon, or closeIcon={false} hides the button.
 */
import { useState } from 'react';
import { Button, Drawer, Tag } from '@/components';

const rows = [
  ['Vendor', 'CV Beta'],
  ['Item', 'Printer toner'],
  ['Qty', '24 pcs'],
  ['Total', 'Rp 4.800.000'],
];

export default function Demo() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>Open styled drawer</Button>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="PO-0451"
        extra={<Tag color="success">Approved</Tag>}
        closeIcon={false}
        footer={
          <Button type="primary" block onClick={() => setOpen(false)}>
            Done
          </Button>
        }
        classNames={{
          mask: 'bg-black/20',
          header: 'bg-page dark:bg-page-dark',
          title: 'text-lg',
          body: 'p-0',
          footer: 'border-t-0 pb-6',
        }}
        styles={{ root: { borderTopLeftRadius: 16, borderBottomLeftRadius: 16 } }}
      >
        <dl className="divide-y divide-line dark:divide-line-dark">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between px-6 py-3">
              <dt className="text-ink/65 dark:text-ink-dark/65">{k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </Drawer>
    </>
  );
}
