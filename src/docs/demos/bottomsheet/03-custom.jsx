/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: className / style mengenai panel sheet, dan classNames / styles mengatur bagian lainnya (mask, handle, header, title, close, body, footer). Setiap bagian bertanda data-slot, mis. bottom-sheet-handle, untuk CSS sendiri.
 * description.en: className / style reach the sheet panel, and classNames / styles style the other parts (mask, handle, header, title, close, body, footer). Every part carries data-slot, e.g. bottom-sheet-handle, for your own CSS.
 */
import { useState } from 'react';
import { BottomSheet, Button } from '@/components';
import { Phone } from '../swipeaction/_phone.jsx';

export default function Demo() {
  const [open, setOpen] = useState(false);
  return (
    <Phone title="Detail barang">
      <div className="grid h-full place-items-center p-4">
        <Button type="primary" onClick={() => setOpen(true)}>
          Lihat detail
        </Button>
      </div>
      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        snapPoints={[300]}
        getContainer={false}
        title="Kursi kantor ergonomis"
        locale={{ close: 'Tutup', resize: 'Ubah tinggi' }}
        className="rounded-t-3xl"
        classNames={{
          mask: 'bg-primary/30',
          header: 'border-b-0',
          title: 'text-primary',
          body: 'bg-page dark:bg-page-dark',
          footer: 'border-t-0',
        }}
        styles={{ handle: { height: 28 } }}
        footer={
          <Button type="primary" block onClick={() => setOpen(false)}>
            Tambah ke PR
          </Button>
        }
      >
        <p>Jumlah: 12 unit</p>
        <p>Pemasok: CV Beta Mandiri</p>
      </BottomSheet>
    </Phone>
  );
}
