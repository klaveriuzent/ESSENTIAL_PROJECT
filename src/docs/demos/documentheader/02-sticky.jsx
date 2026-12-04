/**
 * title: Menempel di atas & layar sempit
 * title.en: Sticky & narrow screens
 * description: sticky membuat header tetap di atas saat isi halaman digulir, dan bayangannya muncul begitu header menempel (stickyTop untuk jarak dari atas, mis. di bawah header aplikasi). Kotak ini sengaja sempit: karena lebarnya di bawah collapseBelow, aksi dilipat menjadi satu tombol utama dan menu. children tampil di bawah meta, cocok untuk Alert atau Steps.
 * description.en: sticky keeps the header at the top while the page scrolls, with a shadow once it is stuck (stickyTop sets the offset, e.g. under an app header). This box is narrow on purpose: being below collapseBelow, the actions fold into one main button and a menu. children show under the meta, good for an Alert or Steps.
 */
import { Alert, CheckIcon, DocumentHeader, XIcon } from '@/components';

const ACTIONS = [
  { key: 'approve', label: 'Setujui', type: 'primary', icon: <CheckIcon /> },
  { key: 'reject', label: 'Tolak', danger: true, icon: <XIcon /> },
  { key: 'revise', label: 'Minta revisi' },
  { key: 'print', label: 'Cetak' },
];

export default function Demo() {
  return (
    <div className="mx-auto h-96 max-w-md overflow-y-auto rounded-lg border border-line bg-page dark:border-line-dark dark:bg-page-dark">
      <DocumentHeader
        sticky
        type="Purchase Requisition"
        number="PR-2026-0418"
        statusTag={{ label: 'Menunggu approval', color: 'warning' }}
        actions={ACTIONS}
        meta={[
          { label: 'Pemohon', value: 'Budi Santoso' },
          { label: 'Total', value: 'Rp 64.750.000' },
        ]}
        locale={{ more: 'Aksi lain', actions: 'Aksi' }}
      >
        <Alert type="warning" message="PR ini melewati sisa budget CC-101-20 sebesar Rp 32,75 jt." />
      </DocumentHeader>
      <div className="grid gap-3 p-4">
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className="rounded-md border border-line bg-surface p-3 text-sm dark:border-line-dark dark:bg-surface-dark">
            Baris {i + 1} · Sparepart excavator, qty {(i % 4) + 1}
          </div>
        ))}
      </div>
    </div>
  );
}
