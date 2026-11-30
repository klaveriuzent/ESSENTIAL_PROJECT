/**
 * title: Bisa ditutup, aksi, dan banner
 * title.en: Closable, action, and banner
 * description: closable menampilkan tombol × (kotak menyusut halus saat ditutup). action menaruh tombol di kanan. banner membuat bar selebar halaman tanpa sudut membulat, cocok di atas halaman.
 * description.en: closable shows a × button (the box shrinks smoothly when closed). action puts a button on the right. banner makes a full-width bar without rounded corners, good at the top of a page.
 */
import { Alert, Button } from '@/components';

export default function Demo() {
  return (
    <div className="space-y-3">
      <Alert banner message="System maintenance on Saturday 22:00 - 23:00. Please save your work." closable />
      <Alert type="info" message="3 purchase requests are waiting for your approval." action={<Button size="small" type="primary">Review</Button>} showIcon />
      <Alert type="success" message="Close me" closable onClose={() => console.log('closed')} />
      <Alert type="error" showIcon closable message="Import failed" description="Row 14: vendor code VND-0991 does not exist." />
    </div>
  );
}
