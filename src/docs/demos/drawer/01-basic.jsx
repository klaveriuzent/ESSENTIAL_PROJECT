/**
 * title: Dasar dan arah muncul
 * title.en: Basic and placement
 * description: open dan onClose mengatur buka/tutup (tombol ×, klik di luar, dan Esc memanggil onClose). placement menentukan dari sisi mana drawer muncul: right (default), left, top, atau bottom.
 * description.en: open and onClose control it (the × button, clicking outside, and Esc call onClose). placement sets the edge it slides in from: right (default), left, top, or bottom.
 */
import { useState } from 'react';
import { Button, Drawer, Radio } from '@/components';

export default function Demo() {
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState('right');

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Radio.Group options={['right', 'left', 'top', 'bottom']} value={placement} onChange={(e) => setPlacement(e.target.value)} />
      <Button type="primary" onClick={() => setOpen(true)}>
        Open
      </Button>
      <Drawer title="Vendor details" placement={placement} open={open} onClose={() => setOpen(false)}>
        <p className="mb-2 font-semibold">PT Sinar Jaya</p>
        <p>Jl. Industri No. 12, Bekasi</p>
        <p>Contact: Budi · 0812-0000-0000</p>
      </Drawer>
    </div>
  );
}
