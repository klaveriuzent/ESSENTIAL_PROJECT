/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian tabel pencocokan (header, title, status, summary, counts, header-cell, row, item, cell, footer, action) tanpa menyalin komponennya. ThreeWayMatch.Badge juga menerima className.
 * description.en: classNames and styles style the parts of the match table (header, title, status, summary, counts, header-cell, row, item, cell, footer, action) without copying the component. ThreeWayMatch.Badge takes className too.
 */
import { ThreeWayMatch } from '@/components';

const lines = [
  { key: '1', item: 'Helm keselamatan', uom: 'Pcs', po: { qty: 40, price: 180000 }, gr: { qty: 40 }, invoice: { qty: 40, price: 180000 } },
  { key: '2', item: 'Toner printer', uom: 'Pcs', po: { qty: 6, price: 410000 }, gr: { qty: 6 }, invoice: { qty: 6, price: 418000 } },
  { key: '3', item: 'Kursi kantor', uom: 'Unit', po: { qty: 4, price: 1550000 }, gr: { qty: 3 }, invoice: { qty: 4, price: 1550000 } },
];

export default function Demo() {
  return (
    <div className="grid gap-4">
      <ThreeWayMatch
        lines={lines}
        tolerance={{ qtyPercent: 0, pricePercent: 1 }}
        view="compact"
        title="PO-0451 · PT Alfa Jaya"
        className="rounded-xl"
        classNames={{
          header: 'bg-primary/5',
          'header-cell': 'text-xs uppercase tracking-wide',
          cell: 'py-3',
          status: 'rounded-md',
        }}
        styles={{ footer: { fontWeight: 600 } }}
      />
      <div>
        <ThreeWayMatch.Badge lines={lines} tolerance={{ qtyPercent: 0, pricePercent: 1 }} showCount className="rounded-md px-3" />
      </div>
    </div>
  );
}
