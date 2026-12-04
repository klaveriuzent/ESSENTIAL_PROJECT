/**
 * title: Dasar
 * title.en: Basic
 * description: items berisi { key, label, children }; isi tab aktif tampil di bawah. icon menambah ikon, disabled menonaktifkan tab. Bisa dipakai dengan keyboard: ← → untuk pindah tab.
 * description.en: items hold { key, label, children }; the active tab's content shows below. icon adds an icon, disabled turns a tab off. Works with the keyboard: ← → to switch tabs.
 */
import { useState } from 'react';
import { FileText, History, Paperclip } from 'lucide-react';
import { Tabs } from '@/components';

const items = [
  { key: 'detail', label: 'Detail', icon: <FileText />, children: 'PO-2026-0012 · PT Alfa Jaya · Rp 57.800.000' },
  { key: 'attachments', label: 'Attachments', icon: <Paperclip />, children: 'quotation.pdf, spec-sheet.xlsx' },
  { key: 'history', label: 'History', icon: <History />, children: 'Created 12 Nov · Approved 14 Nov' },
  { key: 'audit', label: 'Audit (disabled)', disabled: true, children: '-' },
];

export default function Demo() {
  const [active, setActive] = useState('detail');

  return (
    <>
      <Tabs items={items} activeKey={active} onChange={setActive} />
      <p className="mt-4 text-sm text-ink/65 dark:text-ink-dark/65">activeKey: {active}</p>
    </>
  );
}
