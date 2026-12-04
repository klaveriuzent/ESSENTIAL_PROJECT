/**
 * title: Dasar
 * title.en: Basic
 * description: menu berisi {{ items, onClick }}. Item bisa punya icon, extra (mis. shortcut), danger, disabled, type 'divider', dan children untuk sub-menu. Default terbuka saat kursor di atas; trigger={['click']} untuk membuka dengan klik.
 * description.en: menu takes {{ items, onClick }}. Items can have an icon, extra (e.g. a shortcut), danger, disabled, type 'divider', and children for a submenu. It opens on hover by default; trigger={['click']} opens it on click.
 */
import { useState } from 'react';
import { ChevronDown, Copy, FileDown, FileSpreadsheet, FileText, Pencil, Printer, Trash2 } from 'lucide-react';
import { Button, Dropdown } from '@/components';

const items = [
  { key: 'edit', label: 'Edit', icon: <Pencil />, extra: 'Ctrl+E' },
  { key: 'duplicate', label: 'Duplicate', icon: <Copy /> },
  {
    key: 'export',
    label: 'Export',
    icon: <FileDown />,
    children: [
      { key: 'pdf', label: 'PDF', icon: <FileText /> },
      { key: 'excel', label: 'Excel', icon: <FileSpreadsheet /> },
    ],
  },
  { key: 'print', label: 'Print', icon: <Printer />, disabled: true },
  { type: 'divider' },
  { key: 'delete', label: 'Delete', icon: <Trash2 />, danger: true },
];

export default function Demo() {
  const [last, setLast] = useState('-');
  const menu = { items, onClick: ({ key, keyPath }) => setLast(`${key} (keyPath: ${keyPath.join(' ← ')})`) };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Dropdown menu={menu}>
        <Button>
          Hover me <ChevronDown />
        </Button>
      </Dropdown>
      <Dropdown menu={menu} trigger={['click']}>
        <Button type="primary">
          Click me <ChevronDown />
        </Button>
      </Dropdown>
      <span className="text-sm text-ink/65 dark:text-ink-dark/65">onClick: {last}</span>
    </div>
  );
}
