/**
 * title: Aliran anggaran
 * title.en: Budget flow
 * description: Anggaran dibagi ke departemen lalu ke jenis biaya. Field bisa diganti dengan sourceField, targetField, dan weightField; meta memformat nilai di label dan tooltip.
 * description.en: A budget split into departments and then into cost types. The fields can be renamed with sourceField, targetField and weightField; meta formats the values in the labels and tooltip.
 */
import { Sankey } from '@/components';

const data = [
  { from: 'Anggaran 2027', to: 'Produksi', amount: 5200 },
  { from: 'Anggaran 2027', to: 'Logistik', amount: 1900 },
  { from: 'Anggaran 2027', to: 'Umum', amount: 900 },
  { from: 'Produksi', to: 'Bahan baku', amount: 3600 },
  { from: 'Produksi', to: 'Perawatan', amount: 1600 },
  { from: 'Logistik', to: 'Transportasi', amount: 1400 },
  { from: 'Logistik', to: 'Perawatan', amount: 500 },
  { from: 'Umum', to: 'Kantor', amount: 650 },
  { from: 'Umum', to: 'Transportasi', amount: 250 },
];

export default function Demo() {
  return (
    <Sankey
      data={data}
      sourceField="from"
      targetField="to"
      weightField="amount"
      height={320}
      meta={{ amount: { alias: 'Anggaran', formatter: (v) => `Rp ${v.toLocaleString('id-ID')} jt` } }}
      aria-label="Aliran anggaran ke departemen dan jenis biaya"
    />
  );
}
