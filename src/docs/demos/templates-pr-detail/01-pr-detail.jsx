/**
 * title: Detail Purchase Request
 * title.en: Purchase request detail
 * description: Halaman detail siap salin: kepala dokumen dengan nomor, status, SLA, dan tombol keputusan (setujui, minta revisi, tolak dengan alasan); rincian di Descriptions; barang di LineItems mode baca; diskusi di CommentThread; dan di kolom kanan rantai approval (ApprovalFlow) serta riwayat (Timeline). Di layar sempit kolom kanan turun ke bawah.
 * description.en: A ready-to-copy detail page: a document header with the number, status, SLA and decision buttons (approve, ask for a revision, reject with a reason); details in Descriptions; items in read-only LineItems; discussion in CommentThread; and in the right column the approval chain (ApprovalFlow) and history (Timeline). On narrow screens the right column moves below.
 * iframe: 900
 */
import { useState } from 'react';
import { ApprovalFlow, Button, Card, CheckIcon, Col, CommentThread, Descriptions, LineItems, PrinterIcon, ReasonModal, RotateCcwIcon, Row, SlaBadge, Tag, Timeline, XIcon, idID, message } from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { NOW, STATUSES, SLA_ID, formatDate } from '../templates-shared/_data.js';

const HOUR = 36e5;
const PR = {
  number: 'PR-2026-0158',
  title: 'Renovasi ringan ruang rapat lantai 3',
  requester: 'Budi Santoso',
  department: 'Operasional',
  costCenter: 'CC-101-20 · Operasional',
  needBy: NOW + 10 * 24 * HOUR,
  submitted: NOW - 20 * HOUR,
  deadline: NOW + 28 * HOUR,
  priority: 'Tinggi',
  note: 'Ruang rapat lantai 3 dipakai untuk pelatihan mulai bulan depan; kabel, stop kontak, dan cat dinding perlu diganti.',
};

const LINES = [
  { key: 1, item: 'Kabel HDMI 5 m', qty: 6, unit: 'Pcs', price: 185000 },
  { key: 2, item: 'Stop kontak 6 lubang', qty: 12, unit: 'Pcs', price: 96000 },
  { key: 3, item: 'Cat dinding 20 L', qty: 4, unit: 'Pail', price: 1350000 },
  { key: 4, item: 'Jasa pemasangan', qty: 1, unit: 'Lot', price: 2500000 },
];

const FIRST_COMMENTS = [
  { key: 'a1', type: 'activity', author: 'Budi Santoso', content: 'mengajukan PR ini', time: NOW - 20 * HOUR, color: 'primary' },
  { key: 'c1', author: 'Sari Dewi', content: 'Seal 50 mm ada di gudang 2 unit, sisanya beli ya. Mohon lampirkan foto part yang rusak.', time: NOW - 6 * HOUR },
  { key: 'c2', author: 'Budi Santoso', content: 'Siap, foto sudah saya kirim lewat email ke @Sari Dewi.', time: NOW - 5 * HOUR },
];

export default function Demo() {
  const [status, setStatus] = useState('Diajukan');
  const [reason, setReason] = useState(null); // 'reject' | 'revise'
  const [comments, setComments] = useState(FIRST_COMMENTS);
  const decided = status !== 'Diajukan';

  const log = (content, color) => setComments((list) => [...list, { key: `a${list.length}`, type: 'activity', author: 'Rina Kartika', content, time: NOW, color }]);
  const decide = (next, note) => {
    setStatus(next);
    setReason(null);
    log(next === 'Disetujui' ? 'menyetujui PR ini' : next === 'Ditolak' ? `menolak PR ini: ${note}` : `meminta revisi: ${note}`, next === 'Disetujui' ? 'success' : next === 'Ditolak' ? 'danger' : 'warning');
    message.success(`PR ${next.toLowerCase()}`);
  };

  return (
    <Shell active="pr-list" title={PR.number} breadcrumb={[{ title: 'Purchase Request', href: '#' }, { title: PR.number }]}>
      <Card className="mb-4">
        <div className="flex flex-wrap items-start gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold">{PR.title}</h2>
              <Tag color={STATUSES[status]}>{status}</Tag>
              {!decided && <SlaBadge start={PR.submitted} deadline={PR.deadline} locale={SLA_ID} />}
            </div>
            <p className="mt-1 text-sm text-ink/65 dark:text-ink-dark/65">
              {PR.number} · diajukan {PR.requester} ({PR.department}) · {formatDate(PR.submitted)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button icon={<PrinterIcon />} onClick={() => window.print()}>
              Cetak
            </Button>
            <Button icon={<RotateCcwIcon />} disabled={decided} onClick={() => setReason('revise')}>
              Minta revisi
            </Button>
            <Button danger icon={<XIcon />} disabled={decided} onClick={() => setReason('reject')}>
              Tolak
            </Button>
            <Button type="primary" icon={<CheckIcon />} disabled={decided} onClick={() => decide('Disetujui')}>
              Setujui
            </Button>
          </div>
        </div>
      </Card>

      {/* details and approval chain side by side; the items table gets the full width */}
      <Row gutter={[16, 16]}>
        <Col xs={24} xl={16}>
          <Card title="Rincian" className="h-full">
            <Descriptions
              column={{ xs: 1, md: 2 }}
              items={[
                { label: 'Pemohon', children: PR.requester },
                { label: 'Departemen', children: PR.department },
                { label: 'Cost center', children: PR.costCenter },
                { label: 'Dibutuhkan', children: formatDate(PR.needBy) },
                { label: 'Prioritas', children: <Tag color="warning">{PR.priority}</Tag> },
                { label: 'Lampiran', children: <a href="#" className="text-primary hover:underline dark:text-primary-light">foto-part-rusak.jpg</a> },
                { label: 'Catatan', children: PR.note, span: 'filled' },
              ]}
            />
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <Card title="Approval" className="h-full">
            <ApprovalFlow
              items={[
                { title: 'Pemohon', approver: { name: PR.requester, description: PR.department }, status: 'approved', time: formatDate(PR.submitted) },
                { title: 'Kepala departemen', approver: { name: 'Sari Dewi' }, status: 'approved', time: formatDate(NOW - 6 * HOUR), comment: 'Sesuai kebutuhan perawatan.' },
                {
                  title: 'Manajer purchasing',
                  approver: { name: 'Rina Kartika' },
                  status: status === 'Disetujui' ? 'approved' : status === 'Ditolak' ? 'rejected' : status === 'Revisi' ? 'revision' : 'pending',
                },
                { title: 'Direktur keuangan', approver: { name: 'Agus Salim' }, status: status === 'Disetujui' ? 'pending' : 'waiting' },
              ]}
            />
          </Card>
        </Col>
        <Col span={24}>
          <Card title="Barang">
            <LineItems value={LINES} readOnly units={['Pcs', 'Pail', 'Lot']} taxRate={0.11} taxLabel="PPN 11%" />
          </Card>
        </Col>
        <Col xs={24} xl={16}>
          <Card title="Diskusi" className="h-full">
            <CommentThread
              items={comments}
              users={['Sari Dewi', 'Budi Santoso', 'Andi Pratama']}
              currentUser="Rina Kartika"
              placeholder="Tulis komentar, @ untuk menyebut"
              locale={idID.CommentThread}
              onSubmit={(text) => setComments((list) => [...list, { key: `c${list.length}`, author: 'Rina Kartika', content: text, time: NOW }])}
            />
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <Card title="Riwayat" className="h-full">
            <Timeline
              items={[
                { color: 'gray', children: `Draf dibuat · ${formatDate(NOW - 26 * HOUR)}` },
                { color: 'blue', children: `Diajukan oleh ${PR.requester} · ${formatDate(PR.submitted)}` },
                { color: 'green', children: `Disetujui Sari Dewi · ${formatDate(NOW - 6 * HOUR)}` },
                ...(decided ? [{ color: status === 'Disetujui' ? 'green' : status === 'Ditolak' ? 'red' : 'orange', children: `${status} oleh Rina Kartika · ${formatDate(NOW)}` }] : []),
              ]}
            />
          </Card>
        </Col>
      </Row>

      <ReasonModal
        open={!!reason}
        title={reason === 'reject' ? `Tolak ${PR.number}` : `Minta revisi ${PR.number}`}
        reasons={reason === 'reject' ? ['Anggaran tidak cukup', 'Bisa memakai stok', 'Bukan prioritas'] : ['Lengkapi spesifikasi', 'Tambah penawaran pembanding', 'Perbaiki cost center']}
        required
        danger={reason === 'reject'}
        okText={reason === 'reject' ? 'Tolak' : 'Kirim revisi'}
        onOk={(text) => decide(reason === 'reject' ? 'Ditolak' : 'Revisi', text)}
        onCancel={() => setReason(null)}
      />
    </Shell>
  );
}
