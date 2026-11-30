/**
 * title: Bisa diklik (wizard)
 * title.en: Clickable (wizard)
 * description: onChange membuat setiap langkah bisa diklik untuk berpindah, cocok untuk form bertahap. disabled pada item mencegah lompat ke langkah tersebut. subTitle menambah keterangan kecil di samping judul.
 * description.en: onChange makes every step clickable to move between them, good for multi-step forms. disabled on an item prevents jumping to it. subTitle adds a small note next to the title.
 */
import { useState } from 'react';
import { Card, Steps } from '@/components';

const items = [
  { title: 'Vendor', subTitle: '1 min' },
  { title: 'Items', subTitle: '3 min' },
  { title: 'Review' },
  { title: 'Submit', disabled: true },
];

export default function Demo() {
  const [current, setCurrent] = useState(0);

  return (
    <>
      <Steps items={items} current={current} onChange={setCurrent} />
      <Card className="mt-6">Content of step {current + 1}: {items[current].title}</Card>
    </>
  );
}
