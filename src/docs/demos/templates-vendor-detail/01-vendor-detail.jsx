/**
 * title: Profil vendor
 * title.en: Vendor profile
 * description: Halaman satu vendor siap salin: kepala halaman dengan nama, status, nilai, kategori, dan aksi (buat PO, ubah data, blokir dengan alasan lewat ReasonModal); Alert bila ada dokumen legal yang sudah atau hampir habis masa berlakunya; empat kotak KPI (belanja tahun ini, jumlah PO, ketepatan kirim, PO terbuka); data perusahaan dan kontak di Descriptions; VendorScorecard dengan tren per kuartal; belanja per bulan (Column); riwayat PO di Table dengan status dan keterlambatan; dokumen legal dengan masa berlaku (baris kedaluwarsa merah, yang berakhir dalam 60 hari kuning) dan unggah dokumen pengganti; serta catatan evaluasi di CommentThread.
 * description.en: A ready-to-copy page for one vendor: a page header with the name, status, grade, categories and actions (create a purchase order, edit, block with a reason through ReasonModal); an Alert when a legal document has expired or is about to; four KPI tiles (spend this year, number of orders, on-time delivery, open orders); company and contact details in Descriptions; VendorScorecard with a trend per quarter; spend per month (Column); the order history in a Table with status and delays; legal documents with their expiry (expired rows red, those ending within 60 days yellow) and uploading a replacement; and evaluation notes in CommentThread.
 * iframe: 1400
 */
import { useState } from 'react';
import {
  Alert,
  Avatar,
  BanIcon,
  Button,
  Card,
  CircleCheckIcon,
  ClipboardListIcon,
  Col,
  ConfigProvider,
  Column,
  CommentThread,
  Descriptions,
  Dropdown,
  EllipsisIcon,
  EyeIcon,
  PencilIcon,
  PlusIcon,
  ReasonModal,
  Row,
  Statistic,
  Table,
  Tag,
  TruckIcon,
  Upload,
  UploadIcon,
  VendorScorecard,
  WalletIcon,
  idID,
  initialsOf,
  message,
} from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { DAY, NOW, PO_STATUSES, SCORECARD_ID, VENDOR, VENDOR_CRITERIA, VENDOR_DOCUMENTS, VENDOR_POS, VENDOR_SPEND, formatDate, gradeOf, rupiah, shortRupiah } from '../templates-shared/_data.js';

const V = VENDOR['V-0027'];
const WARN_DAYS = 60;
const HOUR = 36e5;

/** Days until a document expires (negative = already expired), or null without an expiry. */
const daysLeft = (doc) => (doc.expires == null ? null : Math.ceil((doc.expires - NOW) / DAY));
const docState = (doc) => {
  const d = daysLeft(doc);
  if (d === null) return { key: 'none', color: 'default', label: 'Tanpa masa berlaku' };
  if (d < 0) return { key: 'expired', color: 'error', label: `Kedaluwarsa ${-d} hari lalu` };
  if (d <= WARN_DAYS) return { key: 'near', color: 'warning', label: `Berakhir ${d} hari lagi` };
  return { key: 'valid', color: 'success', label: 'Berlaku' };
};

const active = VENDOR_POS.filter((p) => p.status !== 'Dibatalkan');
const finished = VENDOR_POS.filter((p) => p.status === 'Selesai');
const open = VENDOR_POS.filter((p) => p.status === 'Terbit' || p.status === 'Diterima sebagian');
const spend = active.reduce((s, p) => s + p.amount, 0);
const onTime = Math.round((finished.filter((p) => !p.late).length / finished.length) * 100);

const FIRST_NOTES = [
  { key: 'a1', type: 'activity', author: 'Rina Kartika', content: `mencatat evaluasi Q3: skor ${V.history[2].score} (nilai ${gradeOf(V.history[2].score)})`, time: NOW - 66 * DAY, color: 'warning' },
  {
    key: 'c1',
    author: 'Bayu Saputra',
    content: 'Dua kiriman kabel tray bulan ini terlambat 2–4 hari, dan satu batang penyok. Barang pengganti datang cepat.',
    time: NOW - 40 * DAY,
  },
  { key: 'c2', author: 'Hadi Kusuma', content: 'Sudah dibahas dengan Pak Taufik; mereka menambah satu armada. Kita pantau ketepatan kirim kuartal ini.', time: NOW - 38 * DAY },
  { key: 'a2', type: 'activity', author: 'Rina Kartika', content: `mencatat evaluasi Q4: skor ${V.history[3].score} (nilai ${gradeOf(V.history[3].score)})`, time: NOW - 5 * DAY, color: 'success' },
  { key: 'c3', author: 'Rina Kartika', content: 'Surat keterangan domisili sudah habis; vendor diminta mengirim yang baru sebelum PO berikutnya.', time: NOW - 3 * HOUR },
];

export default function Demo() {
  const [docs, setDocs] = useState(VENDOR_DOCUMENTS);
  const [notes, setNotes] = useState(FIRST_NOTES);
  const [blocked, setBlocked] = useState(null);
  const [blocking, setBlocking] = useState(false);

  const expired = docs.filter((d) => docState(d).key === 'expired');
  const near = docs.filter((d) => docState(d).key === 'near');

  /** A new file for a document: one more year of validity (or none when it never expires). */
  const replace = (doc, file) => {
    setDocs((list) => list.map((d) => (d.key === doc.key ? { ...d, file: file.name, issued: NOW, expires: d.expires == null ? null : NOW + 365 * DAY } : d)));
    setNotes((list) => [...list, { key: `a${list.length}`, type: 'activity', author: 'Rina Kartika', content: `mengunggah ${doc.name} baru (${file.name})`, time: NOW, color: 'primary' }]);
    message.success(`${doc.name} diperbarui`);
  };

  const poColumns = [
    {
      title: 'Nomor PO',
      dataIndex: 'number',
      width: 130,
      render: (v) => (
        <a href="#" className="font-medium text-primary hover:underline dark:text-primary-light">
          {v}
        </a>
      ),
    },
    { title: 'Tanggal', dataIndex: 'date', width: 120, render: formatDate, sorter: (a, b) => a.date - b.date },
    {
      title: 'Barang',
      dataIndex: 'title',
      width: 220,
      render: (v, r) => (
        <span className="block min-w-0">
          <span className="block truncate">{v}</span>
          <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{r.lines} baris</span>
        </span>
      ),
    },
    { title: 'Nilai', dataIndex: 'amount', align: 'right', width: 140, render: (v) => <span className="tabular-nums">{rupiah(v)}</span>, sorter: (a, b) => a.amount - b.amount },
    { title: 'Status', dataIndex: 'status', width: 150, render: (s) => <Tag color={PO_STATUSES[s]}>{s}</Tag> },
    {
      title: 'Pengiriman',
      dataIndex: 'late',
      width: 130,
      render: (v, r) => (r.status !== 'Selesai' ? <span className="text-ink/65 dark:text-ink-dark/65">-</span> : v ? <Tag color="warning">Terlambat {v} hari</Tag> : <Tag color="success">Tepat waktu</Tag>),
    },
  ];

  const docColumns = [
    {
      title: 'Dokumen',
      dataIndex: 'name',
      width: 210,
      render: (v, r) => (
        <span className="block min-w-0">
          <span className="block font-medium">{v}</span>
          <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{r.number}</span>
        </span>
      ),
    },
    { title: 'Berlaku s.d.', dataIndex: 'expires', width: 120, render: (v) => (v == null ? <span className="text-ink/65 dark:text-ink-dark/65">-</span> : formatDate(v)) },
    { title: 'Status', key: 'state', width: 160, render: (_, r) => <Tag color={docState(r).color}>{docState(r).label}</Tag> },
    {
      title: <span className="sr-only">Aksi</span>,
      key: 'actions',
      width: 96,
      align: 'center',
      render: (_, r) => (
        <span className="inline-flex gap-1">
          <Button type="text" size="small" icon={<EyeIcon />} aria-label={`Lihat ${r.name}`} onClick={() => message.info(`Membuka ${r.file}`)} />
          <Upload
            accept=".pdf,image/*"
            showUploadList={false}
            beforeUpload={(file) => {
              replace(r, file);
              return false;
            }}
          >
            <Button type="text" size="small" icon={<UploadIcon />} aria-label={`Unggah ${r.name} baru`} />
          </Upload>
        </span>
      ),
    },
  ];

  return (
    <ConfigProvider locale={idID}>
      <Shell active="vendors" title={V.name} breadcrumb={[{ title: 'Vendor', href: '#' }, { title: V.name }]}>
        <Card className="mb-4">
          <div className="flex flex-wrap items-start gap-4">
            <Avatar size={56} variant="gradient">
              {initialsOf(V.name.replace(/^(PT|CV) /, ''))}
            </Avatar>
            <div className="min-w-0 flex-1 basis-64">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold">{V.name}</h2>
                {blocked ? <Tag color="error">Diblokir</Tag> : <Tag color="success">Aktif</Tag>}
                <VendorScorecard.Grade grade={gradeOf(V.score)} />
              </div>
              <p className="mt-1 text-sm text-ink/65 dark:text-ink-dark/65">
                {V.key} · vendor sejak {V.since} · {V.city}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {V.categories.map((c) => (
                  <Tag key={c}>{c}</Tag>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button icon={<PencilIcon />} onClick={() => message.info('Ubah data vendor')}>
                Ubah data
              </Button>
              <Button type="primary" icon={<PlusIcon />} disabled={!!blocked} onClick={() => message.info(`Buat PO untuk ${V.name}`)}>
                Buat PO
              </Button>
              <Dropdown
                trigger={['click']}
                placement="bottomRight"
                menu={{
                  items: blocked ? [{ key: 'unblock', label: 'Buka blokir', icon: <CircleCheckIcon /> }] : [{ key: 'block', label: 'Blokir vendor', icon: <BanIcon />, danger: true }],
                  onClick: ({ key }) => {
                    if (key === 'block') setBlocking(true);
                    else {
                      setBlocked(null);
                      message.success(`${V.name} aktif kembali`);
                    }
                  },
                }}
              >
                <Button icon={<EllipsisIcon />} aria-label="Aksi lain" />
              </Dropdown>
            </div>
          </div>
        </Card>

        {blocked && <Alert type="error" showIcon className="mb-4" message="Vendor diblokir" description={`${blocked}. PO baru tidak bisa dibuat untuk vendor ini.`} />}
        {(expired.length > 0 || near.length > 0) && (
          <Alert
            type={expired.length ? 'error' : 'warning'}
            showIcon
            className="mb-4"
            message={[expired.length && `${expired.length} dokumen kedaluwarsa`, near.length && `${near.length} dokumen berakhir dalam ${WARN_DAYS} hari`].filter(Boolean).join(' · ')}
            description={`${[...expired, ...near].map((d) => d.name).join(', ')}. Minta dokumen baru ke ${V.contact} (${V.email}).`}
          />
        )}

        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<WalletIcon />} color="primary" title="Belanja 2026" value={spend} formatter={shortRupiah} />
              <p className="mt-2 text-xs text-ink/65 dark:text-ink-dark/65">Tanpa PO yang dibatalkan</p>
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<ClipboardListIcon />} color="info" title="PO tahun ini" value={active.length} />
              <p className="mt-2 text-xs text-ink/65 dark:text-ink-dark/65">Rata-rata {shortRupiah(spend / active.length)} per PO</p>
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<TruckIcon />} color={onTime >= 85 ? 'success' : 'warning'} title="Kirim tepat waktu" value={onTime} suffix="%" />
              <p className="mt-2 text-xs text-ink/65 dark:text-ink-dark/65">Dari {finished.length} PO yang selesai</p>
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<ClipboardListIcon />} color="warning" title="PO terbuka" value={open.reduce((s, p) => s + p.amount, 0)} formatter={shortRupiah} />
              <p className="mt-2 text-xs text-ink/65 dark:text-ink-dark/65">{open.length} PO menunggu barang</p>
            </Card>
          </Col>
        </Row>

        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} xl={14}>
            <Card title="Data perusahaan" className="h-full">
              <Descriptions
                column={{ xs: 1, md: 2 }}
                items={[
                  { label: 'Nama', children: V.name },
                  { label: 'Kode vendor', children: V.key },
                  { label: 'NPWP', children: V.npwp },
                  { label: 'Termin standar', children: `${V.terms} hari setelah invoice` },
                  { label: 'Rekening', children: V.bank },
                  { label: 'Kategori', children: V.categories.join(', ') },
                  { label: 'Alamat', children: V.address, span: 'filled' },
                  { label: 'Kontak', children: `${V.contact} · ${V.role}` },
                  { label: 'Telepon', children: V.phone },
                  {
                    label: 'Email',
                    children: (
                      <a href={`mailto:${V.email}`} className="text-primary hover:underline dark:text-primary-light">
                        {V.email}
                      </a>
                    ),
                  },
                ]}
              />
            </Card>
          </Col>
          <Col xs={24} xl={10}>
            <VendorScorecard className="h-full" vendor={{ name: 'Rapor vendor', description: 'Evaluasi per kuartal 2026', scores: V.scores, history: V.history }} criteria={VENDOR_CRITERIA} locale={SCORECARD_ID} />
          </Col>
        </Row>

        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} xl={9}>
            <Card title="Belanja per bulan" className="h-full">
              <Column data={VENDOR_SPEND} xField="month" yField="value" height={260} meta={{ value: { alias: 'Belanja', formatter: shortRupiah } }} aria-label={`Belanja ke ${V.name} per bulan, 2026`} />
            </Card>
          </Col>
          <Col xs={24} xl={15}>
            <Card title="Dokumen legal" className="h-full">
              <Table
                rowKey="key"
                dataSource={docs}
                columns={docColumns}
                pagination={false}
                scroll={{ x: 'max-content' }}
                size="small"
                rowClassName={(r) => (docState(r).key === 'expired' ? 'bg-danger/[0.06]' : docState(r).key === 'near' ? 'bg-warning/[0.07]' : '')}
              />
            </Card>
          </Col>
          <Col span={24}>
            <Card title="Riwayat PO" extra={<span className="text-sm text-ink/65 dark:text-ink-dark/65">{VENDOR_POS.length} PO</span>}>
              <Table rowKey="key" dataSource={VENDOR_POS} columns={poColumns} pagination={{ pageSize: 6 }} scroll={{ x: 'max-content' }} size="small" />
            </Card>
          </Col>
          <Col span={24}>
            <Card title="Catatan evaluasi">
              <CommentThread
                className="max-w-3xl"
                items={notes}
                users={['Bayu Saputra', 'Hadi Kusuma', 'Wulan Sari']}
                currentUser="Rina Kartika"
                placeholder="Tulis catatan, @ untuk menyebut"
                locale={idID.CommentThread}
                onSubmit={(text) => setNotes((list) => [...list, { key: `c${list.length}`, author: 'Rina Kartika', content: text, time: NOW }])}
              />
            </Card>
          </Col>
        </Row>

        <ReasonModal
          open={blocking}
          title={`Blokir ${V.name}`}
          description="Vendor yang diblokir tidak bisa dipilih di PO baru. PO yang sudah terbit tetap berjalan."
          reasons={['Dokumen legal tidak lengkap', 'Kualitas barang berulang kali buruk', 'Sering terlambat kirim', 'Dalam pemeriksaan internal']}
          required
          danger
          okText="Blokir"
          onOk={(text) => {
            setBlocked(text);
            setBlocking(false);
            setNotes((list) => [...list, { key: `a${list.length}`, type: 'activity', author: 'Rina Kartika', content: `memblokir vendor: ${text}`, time: NOW, color: 'danger' }]);
            message.success(`${V.name} diblokir`);
          }}
          onCancel={() => setBlocking(false)}
        />
      </Shell>
    </ConfigProvider>
  );
}
