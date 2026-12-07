/**
 * title: Kolom tambahan dan ringkasan sendiri
 * title.en: Extra columns and own summary
 * description: columns menambah isian per baris sebelum kolom jumlah, misalnya catatan atau tanggal butuh; tanpa render isinya kotak teks, dengan render Anda menggambar sendiri dan mengubah baris lewat update. summaryRender mengganti baris subtotal, pajak, dan total bawaan dengan ringkasan sendiri. classNames mengatur bagian lain (table, row, cell, summary, summary-row, total, add, ...).
 * description.en: columns adds fields per line before the amount, e.g. a note or a needed-by date; without render it is a text box, with render you draw it yourself and change the line through update. summaryRender replaces the built-in subtotal, tax and total rows with your own summary. classNames style the other parts (table, row, cell, summary, summary-row, total, add, ...).
 */
import { useState } from 'react';
import { LineItems, Statistic } from '@/components';

const START = [
  { key: '1', item: 'Kursi kantor', qty: 4, unit: 'Unit', price: 1550000, note: 'Warna hitam', urgent: false },
  { key: '2', item: 'Toner printer', qty: 6, unit: 'Pcs', price: 410000, note: '', urgent: true },
];

export default function Demo() {
  const [lines, setLines] = useState(START);
  return (
    <LineItems
      value={lines}
      onChange={setLines}
      units={['Unit', 'Pcs', 'Box']}
      taxRate={0.11}
      columns={[
        { dataIndex: 'note', title: 'Catatan', width: 180 },
        {
          dataIndex: 'urgent',
          title: 'Mendesak',
          width: 96,
          align: 'center',
          render: (v, line, { update, editable }) => (
            <input type="checkbox" aria-label={`Mendesak: ${line.item ?? ''}`} checked={!!v} disabled={!editable} onChange={(e) => update({ urgent: e.target.checked })} />
          ),
        },
      ]}
      classNames={{ row: 'align-top', add: 'border-primary/40 text-primary' }}
      summaryRender={(t, { lines: rows, money }) => (
        <div className="flex flex-wrap justify-end gap-8 rounded-lg bg-page px-4 py-3 dark:bg-page-dark">
          <Statistic title="Baris" value={rows.length} />
          <Statistic title="PPN 11%" value={money(t.tax)} />
          <Statistic title="Total" value={money(t.total)} />
        </div>
      )}
    />
  );
}
