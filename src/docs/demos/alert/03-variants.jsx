/**
 * title: Variasi tampilan
 * title.en: Variants
 * description: variant mengganti tampilan. accent: kotak putih dengan garis warna tebal di kiri, lebih tenang di halaman yang ramai. solid: kotak berwarna penuh dengan teks terang, untuk pesan yang harus menonjol. banner membuatnya selebar halaman tanpa sudut membulat, dan bisa digabung dengan variant.
 * description.en: variant changes the look. accent: a white box with a thick colored stripe on the left, calmer on busy pages. solid: a full-color box with light text, for messages that must stand out. banner makes it full width without rounded corners, and combines with any variant.
 * control: variant = default | accent* | solid
 * control: banner = boolean
 */
import { Alert } from '@/components';

export default function Demo({ variant = 'accent', banner = false }) {
  return (
    <div className="space-y-3">
      <Alert variant={variant} banner={banner} type="success" showIcon message="Purchase request submitted." />
      <Alert variant={variant} banner={banner} type="info" showIcon message="Approval runs every hour." />
      <Alert variant={variant} banner={banner} type="warning" showIcon message="92% of this month's budget is used." closable />
      <Alert
        variant={variant}
        banner={banner}
        type="error"
        showIcon
        message="The vendor email could not be sent"
        description="PT Sinar Jaya's mail server rejected the message. Check the address and try again."
      />
    </div>
  );
}
