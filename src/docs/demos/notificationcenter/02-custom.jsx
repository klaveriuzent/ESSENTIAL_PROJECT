/**
 * title: Atur tampilan panel notifikasi
 * title.en: Style the notification panel
 * description: classNames dan styles mengatur bagian NotificationCenter: root (isi panel), popup (kotak melayang), trigger, badge, header, tabs, list, item, item-title, item-time, empty, footer, dan lainnya. itemRender menggambar isi satu notifikasi sendiri; isinya tetap di dalam baris yang bisa diklik, jadi tanda sudah dibaca tetap berjalan. Setiap bagian bertanda data-slot (notification-center-item, ...).
 * description.en: classNames and styles style the parts of NotificationCenter: root (the panel content), popup (the floating box), trigger, badge, header, tabs, list, item, item-title, item-time, empty, footer, and more. itemRender draws one notification's content yourself; it stays inside the clickable row, so marking as read keeps working. Every part carries data-slot (notification-center-item, ...).
 */
import { NotificationCenter, Tag, message } from '@/components';

const m = 6e4;
const h = 36e5;
const now = Date.now();

const items = [
  { key: 1, type: 'warning', title: 'PR-0138 mendekati batas SLA', description: 'Persetujuan toner printer jatuh tempo 2 jam lagi.', time: now - 12 * m, priority: 'Penting' },
  { key: 2, type: 'success', title: 'PO-2026-0057 disetujui', description: 'Kursi kantor dari PT Alfa Jaya.', time: now - 3 * h },
  { key: 3, type: 'info', title: 'Penawaran baru', description: 'CV Beta Mandiri mengirim penawaran helm keselamatan.', time: now - 30 * h, read: true },
];

export default function Demo() {
  return (
    <div className="flex h-14 items-center justify-between rounded-md border border-line bg-surface px-4 dark:border-line-dark dark:bg-surface-dark">
      <span className="text-sm font-semibold">Pengadaan</span>
      <NotificationCenter
        items={items}
        title="Kabar terbaru"
        tabs={false}
        onViewAll={() => message.info('Buka halaman notifikasi')}
        classNames={{
          trigger: 'rounded-full',
          popup: 'rounded-xl',
          root: 'w-[24rem] rounded-xl',
          header: 'bg-primary text-white',
          'read-all': 'text-white hover:bg-white/15',
          'group-title': 'normal-case tracking-normal',
          'item-time': 'text-primary dark:text-primary-light',
          footer: 'bg-page dark:bg-white/5',
        }}
        styles={{ list: { maxHeight: 320 } }}
        itemRender={(item, { origin }) => (
          <>
            {origin}
            {item.priority && (
              <Tag color="danger" className="shrink-0">
                {item.priority}
              </Tag>
            )}
          </>
        )}
      />
    </div>
  );
}
