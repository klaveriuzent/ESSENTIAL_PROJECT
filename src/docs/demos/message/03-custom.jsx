/**
 * title: Atur tampilan pesan
 * title.en: Style the message
 * description: Objek config menerima className, style, classNames, dan styles per bagian (root, icon, content). message.config({ classNames }) memberi tampilan bawaan untuk semua pesan; nilai di tiap panggilan tetap menang. Pesan bertanda data-slot="message", ikonnya "message-icon", dan isinya "message-content".
 * description.en: The config object takes className, style, classNames and styles per part (root, icon, content). message.config({ classNames }) gives every message a default look; the values in each call still win. The message carries data-slot="message", its icon "message-icon" and its text "message-content".
 */
import { Button, Space, message } from '@/components';

export default function Demo() {
  return (
    <Space wrap>
      <Button
        onClick={() =>
          message.success({
            content: 'Pesanan helm safety tersimpan.',
            className: 'rounded-full border-l-0 px-5',
            classNames: { content: 'font-medium' },
          })
        }
      >
        Bentuk pil
      </Button>
      <Button
        onClick={() =>
          message.info({
            content: 'Stok printer toner diperbarui.',
            classNames: { root: 'bg-primary text-white', icon: '[&_svg]:text-white' },
            styles: { content: { letterSpacing: '0.01em' } },
          })
        }
      >
        Latar berwarna
      </Button>
    </Space>
  );
}
