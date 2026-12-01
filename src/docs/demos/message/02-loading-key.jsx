/**
 * title: Loading, key, dan promise
 * title.en: Loading, key, and promise
 * description: message.loading dengan durasi 0 tetap tampil sampai fungsi yang dikembalikan dipanggil. Pesan dengan key yang sama diperbarui di tempat. Hasil pemanggilan juga bisa di-await untuk menunggu pesan tertutup.
 * description.en: message.loading with a duration of 0 stays until the returned function is called. A message with the same key is updated in place. The result can also be awaited to wait until the message closes.
 */
import { Button, message } from '@/components';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default function Demo() {
  const submit = async () => {
    message.open({ key: 'submit', type: 'loading', content: 'Sending PO to vendor...', duration: 0 });
    await wait(1500);
    message.open({ key: 'submit', type: 'success', content: 'PO-2026-0012 sent.', duration: 2 });
  };

  const chain = async () => {
    const hide = message.loading('Checking stock...', 0);
    await wait(1200);
    hide();
    await message.success('Stock available', 1.5);
    message.info('You can now create the PO.');
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button type="primary" onClick={submit}>
        Send PO (update by key)
      </Button>
      <Button onClick={chain}>Check stock (await)</Button>
      <Button onClick={() => message.destroy()}>Close all</Button>
    </div>
  );
}
