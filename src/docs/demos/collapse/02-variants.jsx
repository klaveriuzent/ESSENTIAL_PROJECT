/**
 * title: Beberapa panel terbuka dan variasi tampilan
 * title.en: Several open panels and display variants
 * description: Tanpa accordion, beberapa panel boleh terbuka bersamaan (activeKey berupa array). extra menaruh isi di kanan judul tanpa membuka/menutup panel. expandIconPosition="end" memindah panah ke kanan, ghost menghilangkan latar dan garis, size mengatur kerapatan, collapsible="disabled" mengunci panel.
 * description.en: Without accordion, several panels can be open at once (activeKey is an array). extra puts content on the right of the title without toggling the panel. expandIconPosition="end" moves the arrow to the right, ghost removes the background and borders, size sets the density, collapsible="disabled" locks a panel.
 */
import { useState } from 'react';
import { Settings } from 'lucide-react';
import { Badge, Button, Collapse } from '@/components';

const items = [
  { key: 'items', label: 'Items (3)', children: 'Office Paper A4 × 20, Printer Toner × 2, Safety Helmet × 10' },
  { key: 'vendor', label: 'Vendor', extra: <Badge count="Verified" color="success" />, children: 'PT Alfa Jaya · Jl. Industri No. 12, Bekasi' },
  { key: 'notes', label: 'Notes', children: 'Deliver before the end of the month.' },
  { key: 'audit', label: 'Audit log (locked)', collapsible: 'disabled', children: '-' },
];

export default function Demo() {
  const [open, setOpen] = useState(['items', 'vendor']);

  return (
    <div className="space-y-6">
      <Collapse
        items={items.map((i) =>
          i.key === 'notes' ? { ...i, extra: <Button type="text" size="small" icon={<Settings />} aria-label="Note settings" onClick={() => alert('settings')} /> } : i
        )}
        activeKey={open}
        onChange={setOpen}
      />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">activeKey: {JSON.stringify(open)}</p>
      <div className="grid gap-6 md:grid-cols-2">
        <Collapse items={items.slice(0, 3)} expandIconPosition="end" size="small" defaultActiveKey={['items']} />
        <Collapse items={items.slice(0, 3)} ghost defaultActiveKey={['vendor']} />
      </div>
    </div>
  );
}
