/**
 * title: Loading, tanpa garis, dan hover
 * title.en: Loading, borderless, and hover
 * description: loading menampilkan placeholder selama data dimuat. bordered={false} mengganti garis tepi dengan bayangan. hoverable memberi efek saat kursor di atas kartu.
 * description.en: loading shows a placeholder while data loads. bordered={false} swaps the border for a shadow. hoverable adds an effect when the pointer is over the card.
 */
import { useState } from 'react';
import { Card } from '@/components';

export default function Demo() {
  const [loading, setLoading] = useState(true);

  return (
    <>
      <label className="mb-3 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={loading} onChange={(e) => setLoading(e.target.checked)} /> loading
      </label>
      <div className="grid gap-4 md:grid-cols-3">
        <Card title="Loading" loading={loading}>
          Data has arrived.
        </Card>
        <Card title="Borderless" bordered={false}>
          Uses a shadow instead of a border.
        </Card>
        <Card title="Hoverable" hoverable>
          Move the pointer over this card.
        </Card>
      </div>
    </>
  );
}
