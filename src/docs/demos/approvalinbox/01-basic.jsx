/**
 * title: Kotak masuk approval
 * title.en: Approval inbox
 * description: Tab Semua / Mendesak / Didelegasikan dengan jumlahnya, pencarian, dan sisa waktu SLA per dokumen; daftar diurutkan dari tenggat terdekat. Centang beberapa dokumen lalu Setujui atau Tolak sekaligus; Tolak selalu meminta alasan. Klik baris (atau Enter) membuka dokumen; panah atas/bawah berpindah baris dan Spasi mencentang. delegation menampilkan banner saat approver sedang cuti.
 * description.en: All / Urgent / Delegated tabs with counts, search, and the SLA time left per document; the list is sorted by the nearest deadline. Tick several documents, then approve or reject them at once; reject always asks for a reason. Clicking a row (or Enter) opens the document; up / down arrows move between rows and Space ticks. delegation shows a banner while the approver is out of office.
 * control: delegation = boolean
 */
import { useState } from 'react';
import { ApprovalInbox, message } from '@/components';

const H = 3600 * 1000;
const at = (hours) => new Date(Date.now() + hours * H).toISOString();
const rupiah = (v) => `Rp ${v.toLocaleString('id-ID')}`;

const START = [
  { key: '1', type: 'PR', number: 'PR-2026-0418', title: 'Sparepart excavator PC200', requester: 'Budi Santoso', amount: 64_750_000, submittedAt: at(-40), deadline: at(6) },
  { key: '2', type: 'PO', number: 'PO-2026-000781', title: 'Filter & oli workshop Binjai', requester: 'Rina Wulandari', amount: 47_835_000, submittedAt: at(-20), deadline: at(52) },
  { key: '3', type: 'PR', number: 'PR-2026-0422', title: 'Laptop kerja 14" (12 unit)', requester: 'Andi Pratama', amount: 146_400_000, submittedAt: at(-70), deadline: at(-3) },
  { key: '4', type: 'Invoice', number: 'INV-SM-2026-1192', title: 'Jasa kalibrasi timbangan', requester: 'Dewi Lestari', amount: 18_200_000, submittedAt: at(-10), deadline: at(110), delegatedFrom: 'Hendra' },
  { key: '5', type: 'PO', number: 'PO-2026-000790', title: 'APD helm & sarung tangan', requester: 'Siti Rahma', amount: 12_400_000, submittedAt: at(-4), deadline: at(140), urgent: true },
  { key: '6', type: 'PR', number: 'PR-2026-0425', title: 'ATK kantor Desember', requester: 'Yoga Saputra', amount: 4_500_000, submittedAt: at(-2), deadline: at(160), delegatedFrom: 'Hendra' },
];

const LOCALE = {
  tabs: { all: 'Semua', urgent: 'Mendesak', delegated: 'Didelegasikan' },
  search: 'Cari nomor, judul, pemohon',
  selectAll: 'Pilih semua',
  selected: (n) => `${n} dipilih`,
  clear: 'Batal pilih',
  approve: 'Setujui',
  reject: 'Tolak',
  approveOne: (no) => `Setujui ${no}`,
  rejectOne: (no) => `Tolak ${no}`,
  rejectTitle: (n) => (n === 1 ? 'Tolak dokumen ini?' : `Tolak ${n} dokumen?`),
  rejectDescription: 'Pemohon akan menerima alasan Anda lewat email.',
  urgent: 'Mendesak',
  from: (name) => `dari ${name}`,
  by: (name) => `oleh ${name}`,
  empty: 'Tidak ada dokumen yang menunggu approval Anda',
  emptySearch: 'Tidak ada dokumen yang cocok',
  delegationTitle: 'Anda sedang cuti',
  delegationText: (to, until) => `Approval baru dialihkan ke ${to}${until ? ` sampai ${until}` : ''}.`,
  endDelegation: 'Akhiri delegasi',
  list: 'Dokumen menunggu approval',
  reasonModal: { quickReasons: 'Alasan umum', note: 'Catatan', placeholder: 'Jelaskan alasan penolakan', required: 'Isi alasan dulu', cancel: 'Batal' },
  sla: { left: (d) => `sisa ${d}`, overdue: (d) => `lewat ${d}`, units: { d: 'h', h: 'j', m: 'm', s: 'd' }, lang: 'id' },
};

const wait = () => new Promise((r) => setTimeout(r, 600));

export default function Demo({ delegation = false }) {
  const [items, setItems] = useState(START);
  const remove = (keys) => setItems((list) => list.filter((i) => !keys.includes(i.key)));

  return (
    <ApprovalInbox
      className="mx-auto max-w-4xl"
      items={items}
      formatter={rupiah}
      rejectReasons={['Melebihi budget', 'Spesifikasi kurang jelas', 'Minta penawaran pembanding', 'Tidak sesuai kebutuhan']}
      onApprove={async (keys) => {
        await wait();
        remove(keys);
        message.success(`${keys.length} dokumen disetujui`);
      }}
      onReject={async (keys, reason) => {
        await wait();
        remove(keys);
        message.warning(`${keys.length} dokumen ditolak: ${reason}`);
      }}
      onOpen={(item) => message.info(`Buka ${item.number}`)}
      delegation={delegation ? { to: 'Hendra Wijaya', until: '12 Des 2026', onEnd: () => message.info('Delegasi diakhiri') } : undefined}
      maxHeight={420}
      locale={LOCALE}
    />
  );
}
