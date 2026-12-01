/**
 * title: Jenis notifikasi
 * title.en: Notification types
 * description: Kartu notifikasi di pojok kanan atas dengan judul (message) dan penjelasan (description). Hilang sendiri setelah 4,5 detik dan berhenti menghitung saat kursor di atasnya; duration 0 membuatnya tetap tampil.
 * description.en: A notification card in the top right corner with a title (message) and an explanation (description). It closes by itself after 4.5 seconds and pauses while the pointer is over it; duration 0 keeps it open.
 */
import { Button, notification } from '@/components';

export default function Demo() {
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        onClick={() =>
          notification.success({ message: 'PO approved', description: 'PO-2026-0012 was approved by the purchasing manager.' })
        }
      >
        Success
      </Button>
      <Button onClick={() => notification.info({ message: 'New quotation', description: 'PT Sinar Jaya replied to RFQ-2026-0040.' })}>
        Info
      </Button>
      <Button
        onClick={() => notification.warning({ message: 'Delivery late', description: 'PO-2026-0007 is 3 days past the delivery date.' })}
      >
        Warning
      </Button>
      <Button
        onClick={() =>
          notification.error({
            message: 'Sync failed',
            description: 'The PO list could not be synced. Try again in a few minutes.',
            duration: 0,
          })
        }
      >
        Error (stays open)
      </Button>
    </div>
  );
}
