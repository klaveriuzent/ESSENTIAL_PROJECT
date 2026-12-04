/**
 * title: Detail tiket helpdesk
 * title.en: Helpdesk ticket detail
 * description: Halaman detail tiket siap salin: DocumentHeader dengan nomor, status, fakta penting, dan aksi yang mengikuti status (ambil, tugaskan ulang, tunggu pengguna, selesaikan dengan catatan lewat ReasonModal, buka kembali); rincian di Descriptions; percakapan dengan pemohon beserta lampiran di CommentThread; dan di kolom kanan dua SLA (respons pertama dan penyelesaian) dengan SlaBadge bar, aset yang terkait dengan tiket, serta riwayat di Timeline. Di layar sempit kolom kanan turun ke bawah dan aksi dilipat menjadi satu tombol utama dan menu.
 * description.en: A ready-to-copy ticket detail page: DocumentHeader with the number, status, key facts and actions that follow the status (take, reassign, wait for the user, resolve with a note through ReasonModal, reopen); details in Descriptions; the conversation with the requester and its attachments in CommentThread; and in the right column two SLAs (first response and resolution) as SlaBadge bars, the asset linked to the ticket, and the history in a Timeline. On narrow screens the right column moves below and the actions fold into one main button and a menu.
 * iframe: 980
 */
import { useState } from 'react';
import { ArrowRightLeftIcon, Card, CheckIcon, ClockIcon, Col, CommentThread, Descriptions, DocumentHeader, HandIcon, LaptopIcon, Modal, PrinterIcon, ReasonModal, RotateCcwIcon, Row, Select, SirenIcon, SlaBadge, Tag, Timeline, idID, message } from '@/components';
import { ItgaShell } from '../templates-itga-shared/_menu.jsx';
import { HOUR, ME, NOW, PRIORITIES, SLA_ID, TECHNICIANS, TICKET_STATUSES, formatDate } from '../templates-itga-shared/_data.js';

const MIN = 6e4;
const TICKET = {
  number: 'TK-2612-0507',
  title: 'Laptop kantor #024 lambat dan sering mati sendiri',
  requester: 'Sari Dewi',
  department: 'Keuangan',
  location: 'Kantor Pusat · Lt. 4',
  phone: 'Ext. 4127',
  category: 'Perangkat keras',
  priority: 'Tinggi',
  channel: 'Portal layanan',
  created: NOW - 1 * HOUR - 50 * MIN,
  firstResponse: NOW - 1 * HOUR - 25 * MIN,
  description:
    'Sejak Senin laptop butuh hampir 10 menit untuk menyala dan dua kali mati sendiri saat membuka laporan besar. Bagian bawah terasa sangat panas. Saya perlu laptop ini untuk tutup buku minggu depan.',
};
const RESPONSE_SLA = 1 * HOUR;
const RESOLVE_SLA = PRIORITIES[TICKET.priority].hours * HOUR;

const ASSET = {
  code: 'AST-IT-0024',
  name: 'Laptop kantor #024',
  holder: 'Sari Dewi',
  purchased: '2023-03-14',
  warranty: '2026-03-14',
  tickets: 3,
};

const time = (t) => new Date(t).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });

const FIRST_COMMENTS = [
  { key: 'a1', type: 'activity', author: 'Sari Dewi', content: 'membuat tiket lewat portal layanan', time: TICKET.created, color: 'primary' },
  { key: 'a2', type: 'activity', author: 'Yusuf Hidayat', content: `menugaskan tiket ke ${ME}`, time: TICKET.firstResponse - 5 * MIN, color: 'info' },
  {
    key: 'c1',
    author: ME,
    content: '@Sari Dewi terima kasih laporannya. Boleh kirim foto pesan yang muncul sebelum laptop mati? Sementara itu mohon simpan pekerjaan di folder bersama.',
    time: TICKET.firstResponse,
    replies: [
      {
        key: 'c1r1',
        author: 'Sari Dewi',
        content: 'Ini fotonya, muncul sekitar 2 detik sebelum mati. Laporan sudah saya pindah ke folder bersama.',
        time: NOW - 70 * MIN,
        attachments: [
          { name: 'foto-layar-error.jpg', size: '412 KB' },
          { name: 'catatan-kejadian.pdf', size: '88 KB' },
        ],
      },
    ],
  },
  { key: 'a3', type: 'activity', author: ME, content: 'mengubah status ke Dikerjakan', time: NOW - 60 * MIN, color: 'warning' },
  { key: 'c2', author: ME, content: 'Kipas pendingin tersumbat debu dan suhu prosesor mencapai 97°C. Saya bersihkan dan ganti pasta pendingin siang ini; laptop cadangan sudah disiapkan di meja IT.', time: NOW - 20 * MIN },
];

const ACTIONS = (on) => [
  { key: 'take', label: 'Ambil tiket', type: 'primary', icon: <HandIcon />, statuses: ['Baru'], onClick: on.take },
  { key: 'resolve', label: 'Selesaikan', type: 'primary', icon: <CheckIcon />, statuses: ['Dikerjakan', 'Menunggu pengguna'], onClick: on.resolve },
  { key: 'wait', label: 'Tunggu pengguna', icon: <ClockIcon />, statuses: ['Dikerjakan'], onClick: on.wait },
  { key: 'work', label: 'Lanjut kerjakan', icon: <HandIcon />, statuses: ['Menunggu pengguna'], onClick: on.work },
  { key: 'reassign', label: 'Tugaskan ulang', icon: <ArrowRightLeftIcon />, statuses: ['Baru', 'Dikerjakan', 'Menunggu pengguna'], onClick: on.reassign },
  { key: 'reopen', label: 'Buka kembali', icon: <RotateCcwIcon />, statuses: ['Selesai'], onClick: on.reopen },
  { key: 'escalate', label: 'Eskalasi ke vendor servis', icon: <SirenIcon />, overflow: true, statuses: ['Dikerjakan', 'Menunggu pengguna'], onClick: on.escalate },
  { key: 'print', label: 'Cetak', icon: <PrinterIcon />, overflow: true, onClick: () => window.print() },
];

export default function Demo() {
  const [status, setStatus] = useState('Dikerjakan');
  const [assignee, setAssignee] = useState(ME);
  const [doneAt, setDoneAt] = useState();
  const [comments, setComments] = useState(FIRST_COMMENTS);
  const [history, setHistory] = useState([]);
  const [resolving, setResolving] = useState(false);
  const [reassigning, setReassigning] = useState(false);
  const [nextTech, setNextTech] = useState(null);

  const log = (content, color, line) => {
    setComments((list) => [...list, { key: `a${list.length}`, type: 'activity', author: ME, content, time: NOW, color }]);
    setHistory((h) => [...h, { color: color === 'success' ? 'green' : color === 'warning' ? 'orange' : 'blue', children: `${line} · ${time(NOW)}` }]);
  };
  const move = (next, content, color, line) => {
    setStatus(next);
    log(content, color, line);
    message.success(`Status: ${next}`);
  };

  const actions = ACTIONS({
    take: () => {
      setAssignee(ME);
      move('Dikerjakan', 'mengambil tiket ini', 'info', `Diambil ${ME}`);
    },
    resolve: () => setResolving(true),
    wait: () => move('Menunggu pengguna', 'menunggu jawaban pemohon', 'warning', 'Menunggu pengguna'),
    work: () => move('Dikerjakan', 'melanjutkan pengerjaan', 'info', 'Dikerjakan lagi'),
    reassign: () => {
      setNextTech(null);
      setReassigning(true);
    },
    reopen: () => {
      setDoneAt(undefined);
      move('Dikerjakan', 'membuka kembali tiket ini', 'warning', 'Dibuka kembali');
    },
    escalate: () => message.info('Formulir eskalasi ke vendor servis dibuka'),
  });

  return (
    <ItgaShell active="ticket-list" title={TICKET.number} breadcrumb={[{ title: 'Tiket helpdesk', href: '#' }, { title: TICKET.number }]}>
      <div className="mb-4 overflow-hidden rounded-lg border border-line dark:border-line-dark">
        <DocumentHeader
          type="Tiket helpdesk"
          number={TICKET.number}
          title={TICKET.title}
          status={status}
          statusTag={{ label: status, color: TICKET_STATUSES[status] }}
          actions={actions}
          onBack={() => message.info('Kembali ke daftar tiket')}
          meta={[
            { label: 'Pemohon', value: `${TICKET.requester} · ${TICKET.department}` },
            { label: 'Teknisi', value: assignee },
            { label: 'Prioritas', value: <Tag color={PRIORITIES[TICKET.priority].color}>{TICKET.priority}</Tag> },
            { label: 'Dibuat', value: time(TICKET.created) },
            { label: 'Sisa SLA', value: <SlaBadge variant="text" start={TICKET.created} deadline={TICKET.created + RESOLVE_SLA} doneAt={doneAt} locale={SLA_ID} /> },
          ]}
          locale={{ back: 'Kembali', more: 'Aksi lain', actions: 'Aksi' }}
          className="border-b-0"
        />
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={16}>
          <Card title="Rincian" className="mb-4">
            <Descriptions
              column={{ xs: 1, md: 2 }}
              items={[
                { label: 'Kategori', children: TICKET.category },
                { label: 'Kanal', children: TICKET.channel },
                { label: 'Lokasi', children: TICKET.location },
                { label: 'Kontak', children: TICKET.phone },
                { label: 'Respons pertama', children: time(TICKET.firstResponse) },
                { label: 'Batas selesai', children: time(TICKET.created + RESOLVE_SLA) },
                { label: 'Keluhan', children: TICKET.description, span: 'filled' },
              ]}
            />
          </Card>
          <Card title="Percakapan">
            <CommentThread
              items={comments}
              users={['Sari Dewi', ...TECHNICIANS]}
              currentUser={ME}
              placeholder="Balas pemohon, @ untuk menyebut"
              locale={idID.CommentThread}
              onSubmit={(text, { replyTo }) => {
                const item = { key: `c${Math.random().toString(36).slice(2, 7)}`, author: ME, content: text, time: NOW };
                setComments((list) => (replyTo ? list.map((it) => (it.key === replyTo ? { ...it, replies: [...(it.replies ?? []), item] } : it)) : [...list, item]));
              }}
            />
          </Card>
        </Col>

        <Col xs={24} xl={8}>
          <Card title="SLA" className="mb-4">
            <dl className="grid gap-4 text-sm">
              <div>
                <dt className="mb-1 flex items-baseline justify-between gap-2">
                  <span className="font-medium">Respons pertama</span>
                  <span className="text-xs text-ink/65 dark:text-ink-dark/65">target 1 jam</span>
                </dt>
                <dd>
                  <SlaBadge variant="bar" start={TICKET.created} deadline={TICKET.created + RESPONSE_SLA} doneAt={TICKET.firstResponse} locale={SLA_ID} />
                </dd>
              </div>
              <div>
                <dt className="mb-1 flex items-baseline justify-between gap-2">
                  <span className="font-medium">Penyelesaian</span>
                  <span className="text-xs text-ink/65 dark:text-ink-dark/65">target {PRIORITIES[TICKET.priority].hours} jam · {TICKET.priority}</span>
                </dt>
                <dd>
                  <SlaBadge variant="bar" start={TICKET.created} deadline={TICKET.created + RESOLVE_SLA} doneAt={doneAt} locale={SLA_ID} />
                </dd>
              </div>
            </dl>
          </Card>

          <Card title="Aset terkait" className="mb-4">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary-strong dark:bg-primary/20 dark:text-primary-light" aria-hidden="true">
                <LaptopIcon className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <a href="#" className="font-medium text-primary hover:underline dark:text-primary-light">
                  {ASSET.name}
                </a>
                <p className="text-xs text-ink/65 dark:text-ink-dark/65">{ASSET.code}</p>
              </div>
              <Tag color="warning">Garansi habis</Tag>
            </div>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
              <dt className="text-ink/65 dark:text-ink-dark/65">Pemegang</dt>
              <dd>{ASSET.holder}</dd>
              <dt className="text-ink/65 dark:text-ink-dark/65">Dibeli</dt>
              <dd>{formatDate(ASSET.purchased)}</dd>
              <dt className="text-ink/65 dark:text-ink-dark/65">Garansi s.d.</dt>
              <dd>{formatDate(ASSET.warranty)}</dd>
              <dt className="text-ink/65 dark:text-ink-dark/65">Tiket 12 bln</dt>
              <dd>
                <a href="#" className="text-primary hover:underline dark:text-primary-light">
                  {ASSET.tickets} tiket
                </a>
              </dd>
            </dl>
          </Card>

          <Card title="Riwayat">
            <Timeline
              items={[
                { color: 'blue', children: `Dibuat ${TICKET.requester} · ${time(TICKET.created)}` },
                { color: 'blue', children: `Ditugaskan ke ${ME} · ${time(TICKET.firstResponse - 5 * MIN)}` },
                { color: 'green', children: `Respons pertama (25 menit) · ${time(TICKET.firstResponse)}` },
                { color: 'orange', children: `Status Dikerjakan · ${time(NOW - 60 * MIN)}` },
                ...history,
              ]}
            />
          </Card>
        </Col>
      </Row>

      <ReasonModal
        open={resolving}
        title={`Selesaikan ${TICKET.number}`}
        description="Catatan penyelesaian dikirim ke pemohon bersama permintaan penilaian layanan."
        reasons={['Perangkat dibersihkan', 'Komponen diganti', 'Pengaturan diperbaiki', 'Diganti unit cadangan']}
        required
        okText="Selesaikan"
        onOk={(text) => {
          setResolving(false);
          setDoneAt(NOW);
          move('Selesai', `menyelesaikan tiket: ${text}`, 'success', `Diselesaikan ${ME}`);
        }}
        onCancel={() => setResolving(false)}
      />

      <Modal
        open={reassigning}
        title={`Tugaskan ulang ${TICKET.number}`}
        okText="Tugaskan"
        cancelText="Batal"
        okButtonProps={{ disabled: !nextTech }}
        onOk={() => {
          setAssignee(nextTech);
          setReassigning(false);
          log(`menugaskan ulang ke ${nextTech}`, 'info', `Ditugaskan ke ${nextTech}`);
          message.success(`Tiket ditugaskan ke ${nextTech}`);
        }}
        onCancel={() => setReassigning(false)}
      >
        <label htmlFor="reassign-tech" className="mb-1 block text-sm font-medium">
          Teknisi baru
        </label>
        <Select id="reassign-tech" className="w-full" placeholder="Pilih teknisi" value={nextTech} onChange={setNextTech} options={TECHNICIANS.filter((t) => t !== assignee).map((t) => ({ label: t, value: t }))} />
      </Modal>
    </ItgaShell>
  );
}
