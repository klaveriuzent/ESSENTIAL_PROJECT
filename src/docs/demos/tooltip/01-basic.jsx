/**
 * title: Dasar
 * title.en: Basic
 * description: Arahkan kursor (atau fokus dengan Tab) ke elemen untuk melihat title. Cocok untuk tombol ikon tanpa teks. Tooltip juga bekerja pada tombol disabled.
 * description.en: Hover (or Tab-focus) an element to see the title. Great for icon-only buttons. Tooltip also works on disabled buttons.
 */
import { Download, Pencil, Printer, Trash2 } from 'lucide-react';
import { Button, Tooltip } from '@/components';

export default function Demo() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Tooltip title="Edit purchase order">
        <Button icon={<Pencil />} aria-label="Edit purchase order" />
      </Tooltip>
      <Tooltip title="Download as PDF">
        <Button icon={<Download />} aria-label="Download as PDF" />
      </Tooltip>
      <Tooltip title="Delete">
        <Button danger icon={<Trash2 />} aria-label="Delete" />
      </Tooltip>
      <Tooltip title="Printing is not available yet">
        <Button icon={<Printer />} disabled aria-label="Print" />
      </Tooltip>
      <Tooltip title="Tooltips work on any element, not only buttons.">
        <span className="ml-2 cursor-help border-b border-dashed border-ink/40 text-sm">Hover this text</span>
      </Tooltip>
    </div>
  );
}
