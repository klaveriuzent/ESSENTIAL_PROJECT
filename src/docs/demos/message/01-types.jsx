/**
 * title: Jenis pesan
 * title.en: Message types
 * description: Panggil message.success, info, warning, atau error dari mana saja, tanpa JSX. Pesan muncul di atas tengah halaman dan hilang sendiri setelah 3 detik (argumen kedua mengubah durasinya).
 * description.en: Call message.success, info, warning, or error from anywhere, without JSX. The message appears at the top center of the page and closes by itself after 3 seconds (the second argument changes the duration).
 */
import { Button, message } from '@/components';

export default function Demo() {
  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => message.success('Purchase request saved.')}>Success</Button>
      <Button onClick={() => message.info('Approval runs every hour.')}>Info</Button>
      <Button onClick={() => message.warning("92% of this month's budget is used.")}>Warning</Button>
      <Button onClick={() => message.error('The vendor email could not be sent.', 5)}>Error (5 s)</Button>
    </div>
  );
}
