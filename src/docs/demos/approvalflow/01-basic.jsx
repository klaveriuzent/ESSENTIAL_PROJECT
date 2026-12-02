/**
 * title: Dasar
 * title.en: Basic
 * description: Setiap level punya approver, status, waktu, dan catatan. Lencana kecil di avatar menunjukkan keputusannya, dan garis berubah hijau setelah level yang disetujui. Status yang tidak diisi dihitung otomatis: di contoh "Berjalan", hanya dua level pertama yang diberi status, sehingga level berikutnya otomatis menunggu. orientation="horizontal" untuk ringkasan di atas halaman detail.
 * description.en: Each level has an approver, a status, a time, and a note. A small badge on the avatar shows the decision, and the line turns green after an approved level. Missing statuses are worked out: in the "in progress" case only the first two levels have a status, so the next one is waiting automatically. orientation="horizontal" for a summary at the top of a detail page.
 * control: scenario = progress* | revision | done
 * control: orientation = vertical* | horizontal
 */
import { ApprovalFlow } from '@/components';

const people = {
  spv: { name: 'Budi Santoso', description: 'Warehouse' },
  mgr: { name: 'Sari Dewi', description: 'Purchasing' },
  fin: { name: 'Andi Pratama', description: 'Finance' },
  dir: { name: 'Rina Wijaya', description: 'Operations' },
};

const scenarios = {
  progress: [
    { title: 'Supervisor', approver: people.spv, status: 'approved', time: '11 Nov 09:12', comment: 'Needed for line 2 before the audit.' },
    { title: 'Purchasing manager', approver: people.mgr, status: 'approved', time: '11 Nov 14:30' },
    { title: 'Finance', approver: people.fin },
    { title: 'Director', approver: people.dir },
  ],
  revision: [
    { title: 'Supervisor', approver: people.spv, status: 'approved', time: '11 Nov 09:12' },
    { title: 'Purchasing manager', approver: people.mgr, status: 'revision', time: '11 Nov 15:02', comment: 'Price is 12% above the last PO. Please ask for a second quotation.' },
    { title: 'Finance', approver: people.fin, status: 'waiting' },
    { title: 'Director', approver: people.dir, status: 'waiting' },
  ],
  done: [
    { title: 'Supervisor', approver: people.spv, status: 'approved', time: '11 Nov 09:12' },
    { title: 'Purchasing manager', approver: people.mgr, status: 'approved', time: '11 Nov 14:30' },
    { title: 'Finance', approver: people.fin, status: 'approved', time: '12 Nov 10:05', comment: 'Within budget.' },
    { title: 'Director', approver: people.dir, status: 'skipped', time: '12 Nov 10:05', comment: 'Below Rp 25 jt: no director approval needed.' },
  ],
};

export default function Demo({ scenario = 'progress', orientation = 'vertical' }) {
  return <ApprovalFlow items={scenarios[scenario]} orientation={orientation} className={orientation === 'vertical' ? 'max-w-xl' : undefined} />;
}
