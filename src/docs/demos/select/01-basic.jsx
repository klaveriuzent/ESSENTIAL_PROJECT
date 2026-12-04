/**
 * title: Dasar
 * title.en: Basic
 * description: options berisi { label, value, disabled? }. onChange menerima (value, option). Bisa dipakai dengan keyboard: ↑ ↓ untuk memilih, Enter untuk konfirmasi, Esc untuk menutup.
 * description.en: options hold { label, value, disabled? }. onChange receives (value, option). Works with the keyboard: ↑ ↓ to move, Enter to confirm, Esc to close.
 */
import { useState } from 'react';
import { Select } from '@/components';

const options = [
  { label: 'Approved', value: 'approved' },
  { label: 'Pending', value: 'pending' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Archived (disabled)', value: 'archived', disabled: true },
];

export default function Demo() {
  const [value, setValue] = useState('pending');

  return (
    <div className="grid max-w-xs gap-3">
      <Select options={options} value={value} onChange={setValue} aria-label="Status" />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">value: {JSON.stringify(value)}</p>
      <Select options={options} placeholder="With allowClear" allowClear aria-label="Status (allowClear)" />
      <Select options={options} placeholder="Disabled" disabled aria-label="Status (disabled)" />
      <Select options={options} placeholder="Loading" loading aria-label="Status (loading)" />
    </div>
  );
}
