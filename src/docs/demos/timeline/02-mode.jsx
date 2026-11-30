/**
 * title: Label, posisi, dan urutan terbalik
 * title.en: Labels, mode, and reverse
 * description: label menaruh teks (mis. tanggal) di sisi lain garis. mode="alternate" menyusun isi bergantian kiri-kanan, mode="right" menaruh isi di kiri garis. reverse membalik urutan (terbaru di atas).
 * description.en: label puts text (e.g. a date) on the other side of the line. mode="alternate" alternates the content left and right, mode="right" puts the content left of the line. reverse flips the order (newest first).
 */
import { useState } from 'react';
import { Radio, Switch, Timeline } from '@/components';

const items = [
  { label: '10 Nov 2026', children: 'Purchase request created' },
  { label: '11 Nov 2026', children: 'Approved by head of department', color: 'green' },
  { label: '12 Nov 2026', children: 'PO sent to vendor' },
  { label: '20 Nov 2026', children: 'Goods received', color: 'green' },
];

export default function Demo() {
  const [mode, setMode] = useState('left');
  const [reverse, setReverse] = useState(false);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-4 text-sm">
        <Radio.Group optionType="button" size="small" options={['left', 'alternate', 'right']} value={mode} onChange={(e) => setMode(e.target.value)} />
        <label className="flex items-center gap-2">
          <Switch size="small" checked={reverse} onChange={setReverse} /> reverse
        </label>
      </div>
      <Timeline mode={mode} reverse={reverse} items={items} className="max-w-xl" />
    </>
  );
}
