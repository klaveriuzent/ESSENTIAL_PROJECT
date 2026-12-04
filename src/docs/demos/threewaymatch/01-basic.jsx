/**
 * title: Cocokkan PO, GR, dan invoice
 * title.en: Match PO, GR, and invoice
 * description: Setiap baris membandingkan qty dan harga PO dengan qty yang diterima (Good Receive) dan qty serta harga di invoice. tolerance mengatur selisih yang masih boleh (qty %, harga % atau nominal); selisih di dalam toleransi berwarna kuning, di luar toleransi merah. Penerimaan sebagian yang ditagih sesuai yang diterima tetap cocok. onAccept menampilkan tombol untuk menerima selisih; baris yang diterima masuk acceptedKeys. view="compact" merangkum qty dan harga dalam dua kolom.
 * description.en: Each line compares the PO quantity and price with the quantity received (goods receipt) and the quantity and price on the invoice. tolerance sets the allowed difference (qty %, price % or amount); differences within tolerance are yellow, beyond it red. A partial receipt billed as received still matches. onAccept shows a button to accept a variance; accepted lines go into acceptedKeys. view="compact" sums quantities and prices up in two columns.
 * control: view = expanded | compact
 */
import { useState } from 'react';
import { message, ThreeWayMatch } from '@/components';

const rupiah = (v) => `Rp ${Math.round(v).toLocaleString('id-ID')}`;

const LINES = [
  { key: '10', item: 'Filter oli mesin', code: 'MAT-500112', uom: 'pcs', po: { qty: 40, price: 185_000 }, gr: { qty: 40 }, invoice: { qty: 40, price: 185_000 } },
  { key: '20', item: 'Filter solar', code: 'MAT-500118', uom: 'pcs', po: { qty: 40, price: 210_000 }, gr: { qty: 40 }, invoice: { qty: 40, price: 213_000 } },
  { key: '30', item: 'Oli hidrolik 20 L', code: 'MAT-510020', uom: 'pail', po: { qty: 12, price: 1_450_000 }, gr: { qty: 10 }, invoice: { qty: 12, price: 1_450_000 } },
  { key: '40', item: 'Seal kit silinder boom', code: 'MAT-520331', uom: 'set', po: { qty: 2, price: 3_800_000 }, gr: { qty: 2 }, invoice: { qty: 2, price: 4_250_000 } },
  { key: '50', item: 'Grease EP2 16 kg', code: 'MAT-510044', uom: 'pail', po: { qty: 6, price: 980_000 }, gr: { qty: 4 }, invoice: { qty: 4, price: 980_000 } },
  { key: '60', item: 'Lampu kerja LED', code: 'MAT-530210', uom: 'pcs', po: { qty: 8, price: 640_000 }, gr: { qty: 8 }, invoice: null },
];

const LOCALE = {
  item: 'Barang',
  po: 'Purchase order',
  gr: 'Good receive',
  invoice: 'Invoice',
  qty: 'Qty',
  price: 'Harga',
  amount: 'Nilai',
  variance: 'Selisih',
  status: 'Status',
  ordered: 'Pesan',
  received: 'Terima',
  billed: 'Tagih',
  total: 'Total',
  partial: 'diterima sebagian',
  accept: 'Terima selisih',
  statuses: {
    match: 'Cocok',
    tolerance: 'Dalam toleransi',
    mismatch: 'Tidak cocok',
    'missing-gr': 'Belum ada GR',
    'missing-invoice': 'Belum ditagih',
    accepted: 'Selisih diterima',
  },
  summary: (c, n) => `${c.match + c.accepted} dari ${n} baris beres`,
  toleranceNote: (t) => `Toleransi: qty ${t.qtyPercent}%, harga ${t.pricePercent}%`,
};

export default function Demo({ view = 'expanded' }) {
  const [accepted, setAccepted] = useState([]);
  return (
    <ThreeWayMatch
      title="PO-2026-000781 · PT Sarana Teknik Mandiri"
      lines={LINES}
      tolerance={{ qtyPercent: 0, pricePercent: 2 }}
      view={view}
      acceptedKeys={accepted}
      onAccept={(key, line) => {
        setAccepted((a) => [...a, key]);
        message.success(`Selisih ${line.item} diterima`);
      }}
      formatter={rupiah}
      locale={LOCALE}
    />
  );
}
