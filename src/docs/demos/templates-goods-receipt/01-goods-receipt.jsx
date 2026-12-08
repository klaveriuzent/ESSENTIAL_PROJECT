/**
 * title: Penerimaan barang
 * title.en: Goods receipt
 * description: Halaman penerimaan barang atas PO siap salin: DocumentHeader dengan nomor, status, dan aksi (cetak bukti terima, simpan draf, posting, tolak seluruh kiriman lewat ReasonModal); kotak ringkasan nilai yang diterima, yang ditolak, dan baris yang sudah lengkap; lalu EditableGrid berisi qty dipesan, sudah diterima sebelumnya, diterima sekarang, ditolak, dan sisa yang belum datang. Qty di atas sisa PO ditandai salah, barang yang ditolak wajib diberi alasan (required berupa fungsi), dan sisa diwarnai lewat cellStatus. Foto bukti lewat Upload picture-card (wajib bila ada barang ditolak), daftar sisa yang belum datang dengan tombol pengingat ke vendor, riwayat penerimaan sebagian di Timeline, dan ThreeWayMatch untuk melihat PO, penerimaan, dan invoice berdampingan.
 * description.en: A ready-to-copy goods receipt page against a purchase order: DocumentHeader with the number, status and actions (print the receipt, save draft, post, reject the whole delivery through ReasonModal); summary tiles for the value received, the value rejected and the lines complete; then an EditableGrid with the quantity ordered, received earlier, received now, rejected, and what is still to come. A quantity above what is open on the order is flagged, rejected goods need a reason (required as a function), and what is still to come is colored through cellStatus. Photo proof through a picture-card Upload (required once anything is rejected), a list of what is still to come with a reminder to the vendor, the history of partial receipts in a Timeline, and ThreeWayMatch to see the order, receipts and invoice side by side.
 * iframe: 1300
 */
import { useMemo, useState } from 'react';
import {
  Alert,
  BellRingIcon,
  Button,
  Card,
  CircleCheckIcon,
  CircleXIcon,
  Col,
  ConfigProvider,
  DatePicker,
  DocumentHeader,
  EditableGrid,
  Empty,
  Form,
  Image,
  Input,
  PackageCheckIcon,
  PlusIcon,
  PrinterIcon,
  Progress,
  ReasonModal,
  Row,
  SaveIcon,
  SendIcon,
  Statistic,
  Tag,
  ThreeWayMatch,
  Timeline,
  TruckIcon,
  Upload,
  idID,
  message,
} from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { MATCH_ID, NOW, RECEIPTS, RECEIVING_PO, VENDOR, formatDate, isoDate, rupiah } from '../templates-shared/_data.js';

const DOC = { number: 'GR-2026-0418', receiver: 'Bayu Saputra' };
const PO = RECEIVING_PO;
const VENDOR_INFO = VENDOR[PO.vendor];
const REASONS = ['Rusak atau penyok', 'Tidak sesuai spesifikasi', 'Lebih dari PO', 'Kemasan basah', 'Lainnya'];
const STATUS = {
  draft: { label: 'Draf', color: 'default' },
  posted: { label: 'Diposting', color: 'success' },
  rejected: { label: 'Kiriman ditolak', color: 'error' },
};
const TOLERANCE = { qtyPercent: 0, pricePercent: 2 };

// a small drawn photo so the sample works without a server
const photo = (bg, box) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="${bg}"/><rect x="14" y="30" width="52" height="36" rx="2" fill="${box}"/><path d="M14 30l10-12h32l10 12z" fill="#b45309" opacity=".55"/><rect x="34" y="30" width="12" height="36" fill="#fef3c7" opacity=".6"/></svg>`,
  );
const FIRST_PHOTOS = [
  { uid: 'f1', name: 'kiriman-tiba.jpg', status: 'done', url: photo('#dbeafe', '#d97706'), type: 'image/svg+xml' },
  { uid: 'f2', name: 'kabel-tray-penyok.jpg', status: 'done', url: photo('#fee2e2', '#b45309'), type: 'image/svg+xml' },
];

/** Open on the order before this receipt, accepted now, and what is still to come after it. */
const withRest = (row) => {
  const open = row.ordered - row.before;
  const accepted = Math.max(0, (row.now ?? 0) - (row.rejected ?? 0));
  return { ...row, open, accepted, remaining: open - accepted };
};

// this delivery: four cable rolls, fourteen trays of which two are dented, ten of fifteen packs of clamps
const FIRST_NOW = { 'ELK-005': 4, 'ELK-011': 14, 'ELK-018': 0, 'ELK-023': 10 };
const FIRST_ROWS = PO.lines.map((l) =>
  withRest({
    key: l.key,
    code: l.code,
    item: l.item,
    unit: l.unit,
    price: l.price,
    ordered: l.ordered,
    before: l.received,
    now: FIRST_NOW[l.key],
    rejected: l.key === 'ELK-011' ? 2 : 0,
    reason: l.key === 'ELK-011' ? 'Rusak atau penyok' : null,
    note: l.key === 'ELK-011' ? 'Dua batang penyok di ujung' : null,
  }),
);

const restStatus = (v) => (v > 0 ? 'warning' : v === 0 ? 'success' : 'error');
const columns = [
  { key: 'code', title: 'Kode', width: 90, readOnly: true },
  { key: 'item', title: 'Barang', width: 170, readOnly: true },
  { key: 'unit', title: 'Sat.', width: 70, readOnly: true },
  { key: 'ordered', title: 'Dipesan', type: 'number', width: 90, readOnly: true },
  { key: 'before', title: 'Sebelumnya', type: 'number', width: 110, readOnly: true },
  {
    key: 'now',
    title: 'Terima sekarang',
    type: 'number',
    width: 110,
    min: 0,
    precision: 0,
    validate: (v, row) => (v > row.ordered - row.before ? `Lebih dari sisa PO (${row.ordered - row.before})` : null),
  },
  {
    key: 'rejected',
    title: 'Ditolak',
    type: 'number',
    width: 90,
    min: 0,
    precision: 0,
    validate: (v, row) => (v > (row.now ?? 0) ? 'Lebih dari yang diterima sekarang' : null),
    cellStatus: (v) => (v > 0 ? 'error' : undefined),
  },
  { key: 'reason', title: 'Alasan ditolak', type: 'select', width: 170, options: REASONS, required: (row) => (row.rejected > 0 ? 'Barang ditolak perlu alasan' : false) },
  { key: 'remaining', title: 'Sisa', type: 'number', width: 110, readOnly: true, cellStatus: restStatus },
  { key: 'note', title: 'Catatan', width: 180 },
];

export default function Demo() {
  const [rows, setRows] = useState(FIRST_ROWS);
  const [problems, setProblems] = useState(0);
  const [photos, setPhotos] = useState(FIRST_PHOTOS);
  const [preview, setPreview] = useState(null);
  const [status, setStatus] = useState('draft');
  const [rejectAll, setRejectAll] = useState(false);
  const [rejectNote, setRejectNote] = useState('');
  const [form] = Form.useForm();
  const locked = status !== 'draft';

  const received = rows.filter((r) => r.now > 0);
  const rejectedRows = rows.filter((r) => r.rejected > 0);
  const acceptedValue = rows.reduce((s, r) => s + r.accepted * r.price, 0);
  const rejectedValue = rejectedRows.reduce((s, r) => s + r.rejected * r.price, 0);
  const complete = rows.filter((r) => r.remaining === 0).length;
  const toCome = rows.filter((r) => r.remaining > 0);
  // reasons and quantities are checked here too, so the count is right before the first edit
  const issues = Math.max(problems, rows.filter((r) => (r.rejected > 0 && !r.reason) || r.now > r.open || r.rejected > (r.now ?? 0)).length);
  const needsPhoto = rejectedRows.length > 0 && photos.length === 0;
  const ready = received.length > 0 && issues === 0 && !needsPhoto;

  const matchLines = useMemo(
    () =>
      rows.map((r) => {
        const line = PO.lines.find((l) => l.key === r.key);
        const got = r.before + (status === 'rejected' ? 0 : r.accepted);
        return { key: r.key, item: r.item, code: r.code, uom: r.unit, po: { qty: r.ordered, price: r.price }, gr: got ? { qty: got } : null, invoice: line.billed };
      }),
    [rows, status],
  );

  const change = (next, info) => {
    setRows(next.map(withRest));
    setProblems(info?.errors?.size ?? 0);
  };

  const post = async () => {
    try {
      await form.validateFields();
    } catch {
      message.error('Lengkapi data pengiriman');
      return;
    }
    setStatus('posted');
    message.success(`${DOC.number} diposting · stok ${PO.warehouse} bertambah`);
    window.scrollTo({ top: 0 });
  };

  const actions = [
    { key: 'print', label: 'Cetak bukti terima', icon: <PrinterIcon />, onClick: () => message.info(`Bukti terima ${DOC.number} dicetak`) },
    { key: 'draft', label: 'Simpan draf', icon: <SaveIcon />, statuses: ['draft'], onClick: () => message.success('Draf penerimaan disimpan') },
    { key: 'reject', label: 'Tolak seluruh kiriman', icon: <CircleXIcon />, danger: true, overflow: true, statuses: ['draft'], onClick: () => setRejectAll(true) },
    { key: 'post', label: 'Posting penerimaan', type: 'primary', icon: <SendIcon />, statuses: ['draft'], disabled: !ready, onClick: post },
  ];

  const history = [
    ...RECEIPTS.map((g) => ({
      color: 'green',
      label: formatDate(g.date),
      children: (
        <div className="text-sm">
          <div className="font-medium">
            {g.number} · surat jalan {g.note}
          </div>
          <div className="text-ink/75 dark:text-ink-dark/75">{g.lines.map(([item, qty, unit]) => `${item} ${qty} ${unit}`).join(', ')}</div>
          {g.rejected.map(([item, qty, unit, why]) => (
            <div key={item} className="text-danger-strong dark:text-danger-light">
              Ditolak: {item} {qty} {unit} ({why})
            </div>
          ))}
          <div className="text-xs text-ink/65 dark:text-ink-dark/65">Diterima {g.by}</div>
        </div>
      ),
    })),
    {
      color: status === 'posted' ? 'green' : status === 'rejected' ? 'red' : 'blue',
      label: formatDate(NOW),
      children: (
        <div className="text-sm">
          <div className="font-medium">
            {DOC.number} · {STATUS[status].label.toLowerCase()}
          </div>
          {status === 'rejected' ? (
            <div className="text-danger-strong dark:text-danger-light">Seluruh kiriman ditolak: {rejectNote}</div>
          ) : (
            <div className="text-ink/75 dark:text-ink-dark/75">{received.map((r) => `${r.item} ${r.accepted} ${r.unit}`).join(', ') || 'Belum ada barang'}</div>
          )}
          <div className="text-xs text-ink/65 dark:text-ink-dark/65">{status === 'draft' ? `Sedang diperiksa ${DOC.receiver}` : `Oleh ${DOC.receiver}`}</div>
        </div>
      ),
    },
  ];

  return (
    <ConfigProvider locale={idID}>
      <Shell active="gr" title="Penerimaan barang" breadcrumb={[{ title: 'Purchase Order', href: '#' }, { title: 'Penerimaan barang', href: '#' }, { title: DOC.number }]}>
        <DocumentHeader
          type="Penerimaan barang"
          number={DOC.number}
          title={`atas ${PO.number} · ${VENDOR_INFO.name}`}
          status={status}
          statusTag={STATUS[status]}
          actions={actions}
          meta={[
            { label: 'Purchase order', value: PO.number },
            { label: 'Gudang', value: PO.warehouse },
            { label: 'Batas kirim', value: `${formatDate(PO.due)} (lewat 1 hari)` },
            { label: 'Penerima', value: DOC.receiver },
          ]}
          className="mb-4 rounded-lg border"
        />

        {status === 'posted' && (
          <Alert
            type="success"
            showIcon
            className="mb-4"
            message={`${DOC.number} diposting`}
            description={toCome.length ? `${toCome.length} barang masih ditunggu dari ${VENDOR_INFO.name}; PO tetap terbuka.` : `Semua barang ${PO.number} sudah diterima; PO selesai.`}
          />
        )}
        {status === 'rejected' && <Alert type="error" showIcon className="mb-4" message="Seluruh kiriman ditolak" description={`${rejectNote}. Vendor diberi tahu untuk mengirim ulang.`} />}
        {status === 'draft' && needsPhoto && <Alert type="warning" showIcon className="mb-4" message="Tambahkan foto bukti" description="Ada barang yang ditolak; lampirkan minimal satu foto sebelum posting." />}

        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<PackageCheckIcon />} color="success" title="Nilai diterima kali ini" value={rupiah(acceptedValue)} />
              <p className="mt-2 text-xs text-ink/65 dark:text-ink-dark/65">{received.length} baris barang</p>
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<CircleXIcon />} color="danger" title="Nilai ditolak" value={rupiah(rejectedValue)} />
              <p className="mt-2 text-xs text-ink/65 dark:text-ink-dark/65">{rejectedRows.length ? rejectedRows.map((r) => `${r.rejected} ${r.unit} ${r.item}`).join(', ') : 'Tidak ada'}</p>
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<CircleCheckIcon />} color="primary" title="Baris lengkap" value={complete} suffix={`/ ${rows.length}`} />
              <Progress percent={Math.round((complete / rows.length) * 100)} size="small" className="mt-3" aria-label="Baris PO yang sudah lengkap" />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<TruckIcon />} color="warning" title="Masih ditunggu" value={toCome.length} suffix="barang" />
              <p className="mt-2 text-xs text-ink/65 dark:text-ink-dark/65">Termasuk pengganti barang yang ditolak</p>
            </Card>
          </Col>
        </Row>

        <Card className="mb-4" title="Barang diterima">
          <p className="mb-3 text-sm text-ink/65 dark:text-ink-dark/65">
            Isi qty yang datang hari ini (Terima sekarang) dan yang ditolak. Sisa yang belum datang dihitung sendiri: kuning masih ada sisa, hijau lengkap. Barang yang ditolak tetap ditunggu sebagai pengganti.
          </p>
          <EditableGrid columns={columns} value={rows} onChange={change} allowAddRow={false} allowDeleteRow={false} readOnly={locked} height={260} size="small" aria-label={`Barang diterima ${DOC.number}`} />
        </Card>

        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} xl={14}>
            <Card title="Data pengiriman" className="h-full">
              <Form form={form} layout="vertical" requiredMark disabled={locked} initialValues={{ deliveryNote: 'SJ/LT/1213', date: isoDate(NOW), driver: 'Ahmad · B 9123 KXA' }}>
                <Row gutter={16}>
                  <Col xs={24} md={8}>
                    <Form.Item name="deliveryNote" label="No. surat jalan" rules={[{ required: true, message: 'Isi nomor surat jalan' }]}>
                      <Input />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={8}>
                    <Form.Item name="date" label="Tanggal terima" rules={[{ required: true, message: 'Isi tanggal terima' }]}>
                      <DatePicker className="w-full" max={isoDate(NOW)} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={8}>
                    <Form.Item name="driver" label="Pengemudi / kendaraan">
                      <Input />
                    </Form.Item>
                  </Col>
                </Row>
                <Form.Item label="Foto bukti" extra="Foto kiriman saat tiba dan barang yang ditolak. Gambar, maks. 6 file." className="mb-0">
                  <Upload
                    listType="picture-card"
                    accept="image/*"
                    multiple
                    maxCount={6}
                    beforeUpload={() => false}
                    fileList={photos}
                    onChange={({ fileList }) => setPhotos(fileList)}
                    onPreview={(file) => setPreview({ src: file.url ?? file.thumbUrl, alt: file.name })}
                    disabled={locked}
                  >
                    <PlusIcon className="size-5 text-ink/65 dark:text-ink-dark/65" />
                    <span className="text-ink/70 dark:text-ink-dark/70">Tambah foto</span>
                  </Upload>
                </Form.Item>
              </Form>
            </Card>
          </Col>
          <Col xs={24} xl={10}>
            <Card
              title="Sisa yang belum datang"
              className="h-full"
              extra={
                toCome.length > 0 && (
                  <Button size="small" icon={<BellRingIcon />} onClick={() => message.success(`Pengingat dikirim ke ${VENDOR_INFO.contact}`)}>
                    Ingatkan vendor
                  </Button>
                )
              }
            >
              {toCome.length ? (
                <ul className="divide-y divide-line dark:divide-line-dark">
                  {toCome.map((r) => (
                    <li key={r.key} className="flex items-start gap-3 py-2 text-sm">
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{r.item}</span>
                        <span className="block text-xs text-ink/65 dark:text-ink-dark/65">
                          {r.code} · dipesan {r.ordered} {r.unit}
                          {r.rejected > 0 && ` · termasuk ${r.rejected} pengganti barang ditolak`}
                        </span>
                      </span>
                      <span className="text-right">
                        <span className="block font-semibold tabular-nums">
                          {r.remaining} {r.unit}
                        </span>
                        <Tag color="warning" className="mt-1">
                          Lewat batas kirim
                        </Tag>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty description="Semua barang PO sudah datang" />
              )}
            </Card>
          </Col>
        </Row>

        <Row gutter={[16, 16]}>
          <Col xs={24} xl={14}>
            <Card title="Pencocokan PO, penerimaan, dan invoice" className="h-full">
              <ThreeWayMatch title={`${PO.number} · ${VENDOR_INFO.name}`} lines={matchLines} tolerance={TOLERANCE} view="compact" formatter={rupiah} locale={MATCH_ID} />
            </Card>
          </Col>
          <Col xs={24} xl={10}>
            <Card title="Riwayat penerimaan" className="h-full">
              <Timeline items={history} />
            </Card>
          </Col>
        </Row>

        {preview && <Image src={preview.src} alt={preview.alt} rootClassName="hidden" preview={{ open: true, onOpenChange: (open) => !open && setPreview(null) }} />}

        <ReasonModal
          open={rejectAll}
          title={`Tolak seluruh kiriman ${DOC.number}`}
          description="Tidak ada barang yang masuk stok. Vendor diminta mengirim ulang."
          reasons={['Barang tidak sesuai PO', 'Kemasan rusak semua', 'Surat jalan tidak cocok', 'Dikirim ke gudang yang salah']}
          required
          danger
          okText="Tolak kiriman"
          onOk={(text) => {
            setRejectNote(text);
            setStatus('rejected');
            setRejectAll(false);
            message.success('Kiriman ditolak dan vendor diberi tahu');
          }}
          onCancel={() => setRejectAll(false)}
        />
      </Shell>
    </ConfigProvider>
  );
}
