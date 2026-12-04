/**
 * title: Dasar
 * title.en: Basic
 * description: onChange menerima (checked, event). checkedChildren/unCheckedChildren menampilkan teks di dalam switch. size="small" untuk versi kecil, loading untuk menunggu proses.
 * description.en: onChange receives (checked, event). checkedChildren/unCheckedChildren show text inside the switch. size="small" for a smaller one, loading while waiting for a process.
 */
import { useState } from 'react';
import { Switch } from '@/components';

export default function Demo() {
  const [on, setOn] = useState(true);

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Switch checked={on} onChange={setOn} aria-label="Email notifications" />
      <Switch checkedChildren="ON" unCheckedChildren="OFF" defaultChecked aria-label="Auto approve" />
      <Switch size="small" defaultChecked aria-label="Compact view" />
      <Switch loading defaultChecked aria-label="Sync with ERP" />
      <Switch disabled aria-label="Archive (disabled)" />
      <span className="text-sm text-ink/65 dark:text-ink-dark/65">checked: {String(on)}</span>
    </div>
  );
}
