/**
 * title: Atur tampilan kartu dan kolom
 * title.en: Style the cards and columns
 * description: classNames dan styles mengatur bagian papan (column, column-header, card, add, ...) tanpa menyalin komponennya; class Anda menang atas class bawaan, misalnya p-2 menggantikan padding kartu. itemRender menggambar ulang isi kartu dan menerima kolomnya, columnHeaderRender menggambar ulang judul kolom. Seret, keyboard dan klik tetap jalan seperti biasa.
 * description.en: classNames and styles style the board's parts (column, column-header, card, add, ...) without copying the component; your classes win over the built-in ones, e.g. p-2 replaces the card padding. itemRender redraws the card content and receives its column, columnHeaderRender redraws the column title. Dragging, keys and clicks keep working as usual.
 */
import { useState } from 'react';
import { KanbanBoard, Tag } from '@/components';

const columns = [
  { key: 'todo', title: 'Belum dikirim', color: 'warning' },
  { key: 'sent', title: 'Dikirim', color: 'info' },
  { key: 'done', title: 'Diterima', color: 'success' },
];

const initial = [
  { key: 'PO-101', column: 'todo', title: 'Office chairs', vendor: 'PT Alfa Jaya', qty: 12 },
  { key: 'PO-102', column: 'todo', title: 'Printer toner', vendor: 'CV Beta Mandiri', qty: 30 },
  { key: 'PO-103', column: 'sent', title: 'Safety helmets', vendor: 'PT Alfa Jaya', qty: 50 },
  { key: 'PO-104', column: 'done', title: 'Copy paper A4', vendor: 'CV Beta Mandiri', qty: 80 },
];

export default function Demo() {
  const [items, setItems] = useState(initial);
  return (
    <KanbanBoard
      columns={columns}
      items={items}
      onChange={setItems}
      onAddItem={() => {}}
      variant="outlined"
      classNames={{
        column: 'rounded-xl',
        'column-header': 'border-b border-line pb-2 mb-2 dark:border-line-dark',
        card: 'p-2 rounded-lg',
        add: 'justify-center',
      }}
      styles={{ list: { minHeight: 120 } }}
      columnHeaderRender={(col, count) => (
        <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
          <span className="truncate text-sm font-semibold">{col.title}</span>
          <Tag color={col.color}>{count} PO</Tag>
        </span>
      )}
      itemRender={(item, { column }) => (
        <div className="grid gap-0.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium">{item.title}</span>
            <span className="text-xs text-ink/65 tabular-nums dark:text-ink-dark/65">{item.key}</span>
          </div>
          <span className="text-xs text-ink/65 dark:text-ink-dark/65">
            {item.vendor} · {item.qty} pcs · {column.title}
          </span>
        </div>
      )}
    />
  );
}
