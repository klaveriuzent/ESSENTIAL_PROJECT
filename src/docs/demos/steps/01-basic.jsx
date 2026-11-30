/**
 * title: Dasar
 * title.en: Basic
 * description: items berisi { title, description }; current menunjuk langkah yang sedang berjalan (mulai dari 0). Langkah sebelumnya otomatis bertanda selesai. Pada layar sempit (di bawah 532px) Steps otomatis tersusun vertikal.
 * description.en: items hold { title, description }; current points at the step in progress (0-based). Earlier steps are marked finished automatically. On narrow screens (below 532px) Steps switches to a vertical layout.
 */
import { useState } from 'react';
import { Button, Steps } from '@/components';

const items = [
  { title: 'Request', description: 'PR created by user' },
  { title: 'Approval', description: 'Head of department' },
  { title: 'Purchase Order', description: 'PO sent to vendor' },
  { title: 'Received', description: 'Goods receipt' },
];

export default function Demo() {
  const [current, setCurrent] = useState(1);

  return (
    <>
      <Steps items={items} current={current} />
      <div className="mt-6 flex gap-2">
        <Button disabled={current === 0} onClick={() => setCurrent((c) => c - 1)}>
          Previous
        </Button>
        <Button type="primary" disabled={current === items.length} onClick={() => setCurrent((c) => c + 1)}>
          {current >= items.length - 1 ? 'Finish' : 'Next'}
        </Button>
      </div>
    </>
  );
}
