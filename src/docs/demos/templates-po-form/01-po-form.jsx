/**
 * title: Buat Purchase Order
 * title.en: Create a purchase order
 * description: Halaman PO siap salin: DocumentHeader dengan nomor, status, dan aksi (pratinjau cetak, simpan draf, terbitkan); PR yang sudah disetujui dipilih lewat Table dengan pilihan baris, lalu barangnya masuk ke LineItems (kolom PR asal lewat columns; harga dan qty masih bisa diubah sesuai penawaran vendor). Vendor dipilih dengan Select berpencarian, lalu kontak, termin standar, dan nilai vendornya tampil; ada peringatan bila kategori PR tidak biasa dipasok vendor itu. Syarat pembayaran dan pengiriman, TaxSummary dengan PPN 11% dan terbilang, dan PO di atas Rp 50 juta diajukan approval dulu. Pratinjau cetak membuka PrintLayout di Modal.
 * description.en: A ready-to-copy purchase order page: DocumentHeader with the number, status and actions (print preview, save draft, issue); approved requests are picked in a Table with row selection, and their items flow into LineItems (a source request column through columns; price and quantity can still follow the vendor's quotation). The vendor is picked in a searchable Select, then its contact, standard terms and grade show; a warning appears when the vendor does not usually supply a request's category. Payment and delivery terms, TaxSummary with PPN 11% and the amount in words, and orders above Rp 50 million go for approval first. Print preview opens PrintLayout in a Modal.
 * iframe: 1200
 */
import { useMemo, useState } from 'react';
import {
  Alert,
  AmountInWords,
  Card,
  Col,
  ConfigProvider,
  DatePicker,
  Descriptions,
  DocumentHeader,
  Form,
  Input,
  LineItems,
  Modal,
  PrintLayout,
  PrinterIcon,
  Row,
  SaveIcon,
  Select,
  SendIcon,
  Table,
  Tag,
  TaxSummary,
  VendorScorecard,
  computeTax,
  idID,
  message,
} from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { APPROVED_PRS, DAY, NOW, TAX_PO_ID, VENDOR, VENDORS, formatDate, gradeOf, isoDate, rupiah } from '../templates-shared/_data.js';

const NUMBER = 'PO-2026-0231';
const TODAY = isoDate(NOW);
const APPROVAL_LIMIT = 50_000_000;
const UNITS = ['Pcs', 'Unit', 'Rim', 'Box', 'Pak', 'Roll', 'Batang', 'Pail', 'Set', 'Stel', 'Pasang', 'Lot'];
const STATUS = {
  draft: { label: 'Draf', color: 'default' },
  pending: { label: 'Menunggu approval', color: 'warning' },
  issued: { label: 'Terbit', color: 'success' },
};
const PAYMENT_TERMS = [0, 14, 30, 45, 60].map((d) => ({ label: d ? `${d} hari setelah invoice` : 'Tunai saat barang diterima', value: d }));
const DELIVERY_TERMS = ['Franco gudang pembeli', 'Ambil di gudang vendor', 'Kirim bertahap sesuai jadwal'].map((v) => ({ label: v, value: v }));
const WAREHOUSES = [
  { value: 'Gudang Pusat', label: 'Gudang Pusat', address: 'Jl. Contoh Industri No. 1, Bekasi 17520' },
  { value: 'Gudang Cabang Surabaya', label: 'Gudang Cabang Surabaya', address: 'Jl. Contoh Raya No. 9, Surabaya 60293' },
];
const WAREHOUSE = Object.fromEntries(WAREHOUSES.map((w) => [w.value, w]));
const PR = Object.fromEntries(APPROVED_PRS.map((p) => [p.number, p]));

const FIRST_PRS = ['PR-2026-0133', 'PR-2026-0158'];
const INITIAL = {
  vendor: 'V-0012',
  payment: VENDOR['V-0012'].terms,
  delivery: DELIVERY_TERMS[0].value,
  deliveryDate: isoDate(NOW + 10 * DAY),
  warehouse: WAREHOUSES[0].value,
  note: 'Cantumkan nomor PO di surat jalan dan invoice.\nBarang rusak atau tidak sesuai spesifikasi dikembalikan atas biaya vendor.',
  lines: APPROVED_PRS.filter((p) => FIRST_PRS.includes(p.number)).flatMap((p) => p.lines),
};

const linesRule = {
  validator: (_, lines) => {
    const list = lines ?? [];
    if (!list.length) return Promise.reject(new Error('Pilih minimal satu PR atau tambah barang'));
    if (list.some((l) => !l.item || !(l.qty > 0) || !(l.price > 0))) return Promise.reject(new Error('Setiap baris perlu barang, qty, dan harga'));
    return Promise.resolve();
  },
};

export default function Demo() {
  const [form] = Form.useForm();
  const [values, setValues] = useState(INITIAL);
  const [prKeys, setPrKeys] = useState(FIRST_PRS);
  const [status, setStatus] = useState('draft');
  const [preview, setPreview] = useState(false);

  const vendor = VENDOR[values.vendor];
  const lines = useMemo(() => values.lines ?? [], [values.lines]);
  const tax = useMemo(() => computeTax(lines, { ppnRate: 0.11 }), [lines]);
  const needsApproval = tax.total > APPROVAL_LIMIT;
  // categories of the picked requests the vendor does not usually supply
  const otherCategories = vendor ? [...new Set(prKeys.map((k) => PR[k].category))].filter((c) => !vendor.categories.includes(c)) : [];

  const onValuesChange = (changed, all) => {
    // a new vendor brings its standard payment term
    if (changed.vendor && VENDOR[changed.vendor]) {
      form.setFieldValue('payment', VENDOR[changed.vendor].terms);
      all = { ...all, payment: VENDOR[changed.vendor].terms };
    }
    setValues(all);
    if (status !== 'draft') setStatus('draft');
  };

  /** Keeps the lines of requests that stay picked (with their edits), adds the new ones, keeps lines added by hand. */
  const pickRequests = (keys) => {
    const current = form.getFieldValue('lines') ?? [];
    const kept = current.filter((l) => !l.pr || keys.includes(l.pr));
    const have = new Set(kept.map((l) => l.pr));
    const added = keys.filter((k) => !have.has(k)).flatMap((k) => PR[k].lines);
    const next = [...kept, ...added];
    form.setFieldValue('lines', next);
    setValues((v) => ({ ...v, lines: next }));
    setPrKeys(keys);
    if (status !== 'draft') setStatus('draft');
  };

  const submit = async () => {
    try {
      await form.validateFields();
    } catch {
      message.error('Periksa isian yang ditandai merah');
      return;
    }
    setStatus(needsApproval ? 'pending' : 'issued');
    message.success(needsApproval ? `${NUMBER} diajukan ke manajer purchasing` : `${NUMBER} terbit dan dikirim ke ${vendor.name}`);
    window.scrollTo({ top: 0 });
  };

  const actions = [
    { key: 'preview', label: 'Pratinjau cetak', icon: <PrinterIcon />, onClick: () => setPreview(true) },
    { key: 'draft', label: 'Simpan draf', icon: <SaveIcon />, onClick: () => message.success('Draf PO disimpan') },
    { key: 'submit', label: needsApproval ? 'Ajukan approval' : 'Terbitkan PO', type: 'primary', icon: <SendIcon />, disabled: status !== 'draft', onClick: submit },
  ];

  const prColumns = [
    { title: 'Nomor PR', dataIndex: 'number', width: 130, render: (v) => <span className="font-medium">{v}</span> },
    {
      title: 'Judul',
      dataIndex: 'title',
      width: 220,
      render: (v, r) => (
        <span className="block min-w-0">
          <span className="block truncate">{v}</span>
          <span className="block text-xs text-ink/65 dark:text-ink-dark/65">
            {r.department} · {r.requester}
          </span>
        </span>
      ),
    },
    { title: 'Kategori', dataIndex: 'category', width: 110, render: (v) => <Tag color={vendor && !vendor.categories.includes(v) ? 'warning' : 'default'}>{v}</Tag> },
    { title: 'Barang', key: 'lines', width: 80, align: 'right', render: (_, r) => <span className="tabular-nums">{r.lines.length}</span> },
    { title: 'Nilai', dataIndex: 'amount', width: 140, align: 'right', render: (v) => <span className="tabular-nums">{rupiah(v)}</span> },
  ];

  return (
    <ConfigProvider locale={idID}>
      <Shell active="po-new" title="Buat Purchase Order" breadcrumb={[{ title: 'Purchase Order', href: '#' }, { title: NUMBER }]}>
        <DocumentHeader
          type="Purchase Order"
          number={NUMBER}
          title={vendor ? `untuk ${vendor.name}` : 'Vendor belum dipilih'}
          status={status}
          statusTag={STATUS[status]}
          actions={actions}
          meta={[
            { label: 'Dibuat oleh', value: 'Rina Kartika' },
            { label: 'Tanggal', value: formatDate(NOW) },
            { label: 'Dari PR', value: prKeys.length ? `${prKeys.length} PR` : '-' },
            { label: 'Total', value: rupiah(tax.total) },
          ]}
          className="mb-4 rounded-lg border"
        />

        {status === 'pending' && (
          <Alert
            type="warning"
            showIcon
            className="mb-4"
            message="Menunggu approval manajer purchasing"
            description={`Total ${rupiah(tax.total)} di atas ${rupiah(APPROVAL_LIMIT)}. PO dikirim ke vendor setelah disetujui.`}
          />
        )}
        {status === 'issued' && (
          <Alert
            type="success"
            showIcon
            className="mb-4"
            message={`${NUMBER} terbit`}
            description={`Dikirim ke ${vendor.contact} (${vendor.email}). Barang ditunggu di ${values.warehouse} paling lambat ${formatDate(values.deliveryDate)}.`}
          />
        )}

        <Form form={form} layout="vertical" requiredMark initialValues={INITIAL} onValuesChange={onValuesChange}>
          <Row gutter={[16, 16]}>
            <Col xs={24} xl={15}>
              <Card title="PR yang sudah disetujui" extra={<span className="text-sm text-ink/65 dark:text-ink-dark/65">{prKeys.length} dipilih</span>} className="h-full">
                <p className="mb-3 text-sm text-ink/65 dark:text-ink-dark/65">Centang PR yang dibeli dari vendor yang sama. Barangnya langsung masuk ke daftar barang di bawah.</p>
                <Table rowKey="number" dataSource={APPROVED_PRS} columns={prColumns} rowSelection={{ selectedRowKeys: prKeys, onChange: pickRequests }} pagination={false} scroll={{ x: 'max-content' }} size="small" />
              </Card>
            </Col>
            <Col xs={24} xl={9}>
              <Card title="Vendor" className="h-full">
                <Form.Item name="vendor" label="Vendor" rules={[{ required: true, message: 'Pilih vendor' }]}>
                  <Select showSearch placeholder="Cari nama vendor" options={VENDORS.map((v) => ({ label: `${v.name} · ${v.categories.join(', ')}`, value: v.key }))} />
                </Form.Item>
                {vendor && (
                  <>
                    <div className="mb-3 flex items-center gap-2 text-sm">
                      <VendorScorecard.Grade grade={gradeOf(vendor.score)} size="small" />
                      <span className="text-ink/75 dark:text-ink-dark/75">
                        Skor vendor <strong className="tabular-nums">{vendor.score.toLocaleString('id-ID')}</strong> dari 100
                      </span>
                    </div>
                    <Descriptions
                      size="small"
                      column={1}
                      items={[
                        { label: 'Kontak', children: `${vendor.contact} · ${vendor.role}` },
                        { label: 'Telepon', children: vendor.phone },
                        { label: 'Email', children: vendor.email },
                        { label: 'Termin standar', children: vendor.terms ? `${vendor.terms} hari` : 'Tunai' },
                      ]}
                    />
                  </>
                )}
                {otherCategories.length > 0 && (
                  <Alert
                    type="warning"
                    showIcon
                    className="mt-3"
                    message={`${vendor.name} biasanya tidak memasok ${otherCategories.join(' dan ')}`}
                    description="Pastikan barangnya ada di penawaran vendor, atau buat PO terpisah."
                  />
                )}
              </Card>
            </Col>

            <Col span={24}>
              <Card title="Barang">
                <Form.Item name="lines" rules={[linesRule]}>
                  <LineItems
                    units={UNITS}
                    summary={false}
                    columns={[
                      {
                        dataIndex: 'pr',
                        title: 'PR asal',
                        width: 130,
                        render: (v) => (v ? <Tag>{v}</Tag> : <span className="text-ink/65 dark:text-ink-dark/65">Tambahan</span>),
                      },
                    ]}
                  />
                </Form.Item>
                <div className="mt-2 w-full md:ml-auto md:max-w-md">
                  <TaxSummary lines={lines} ppnRate={0.11} inWords="total" locale={TAX_PO_ID} />
                </div>
              </Card>
            </Col>

            <Col span={24}>
              <Card title="Pembayaran & pengiriman">
                <Row gutter={16}>
                  <Col xs={24} md={12} xl={6}>
                    <Form.Item name="payment" label="Termin pembayaran" extra="Terisi dari termin standar vendor">
                      <Select options={PAYMENT_TERMS} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12} xl={6}>
                    <Form.Item name="delivery" label="Cara pengiriman" rules={[{ required: true, message: 'Pilih cara pengiriman' }]}>
                      <Select options={DELIVERY_TERMS} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12} xl={6}>
                    <Form.Item name="deliveryDate" label="Tanggal kirim paling lambat" rules={[{ required: true, message: 'Isi tanggal kirim' }]}>
                      <DatePicker min={TODAY} placeholder="Pilih tanggal" className="w-full" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12} xl={6}>
                    <Form.Item name="warehouse" label="Kirim ke" rules={[{ required: true, message: 'Pilih gudang tujuan' }]} extra={WAREHOUSE[values.warehouse]?.address}>
                      <Select options={WAREHOUSES} />
                    </Form.Item>
                  </Col>
                  <Col span={24}>
                    <Form.Item name="note" label="Catatan untuk vendor" extra="Dicetak di bawah PO">
                      <Input.TextArea rows={3} maxLength={600} showCount />
                    </Form.Item>
                  </Col>
                </Row>
              </Card>
            </Col>
          </Row>
        </Form>

        <Modal open={preview} title="Pratinjau cetak" width={900} footer={null} onCancel={() => setPreview(false)}>
          <div className="overflow-x-auto">
            <PrintLayout
              company={{ name: 'PT Contoh Sejahtera', address: 'Jl. Contoh Raya No. 1, Jakarta 10110', contact: 'Telp. (021) 555 0100 · purchasing@contoh.example' }}
              title="PURCHASE ORDER"
              number={NUMBER}
              meta={[
                { label: 'Tanggal', value: formatDate(NOW) },
                { label: 'Termin', value: values.payment ? `${values.payment} hari` : 'Tunai' },
                { label: 'Kirim s.d.', value: values.deliveryDate ? formatDate(values.deliveryDate) : '-' },
              ]}
              footerNote={NUMBER}
              signatures={[
                { role: 'Dibuat oleh', name: 'Rina Kartika', title: 'Staf Purchasing' },
                { role: 'Disetujui', title: 'Manajer Purchasing' },
                { role: 'Diterima vendor', title: vendor?.name },
              ]}
              footer="PO ini dibuat melalui sistem. Nomor PO wajib dicantumkan di surat jalan dan invoice."
            >
              <div className="mb-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <div className="text-[10px] font-semibold tracking-wide text-neutral-500 uppercase">Kepada</div>
                  <div className="font-semibold">{vendor?.name ?? '-'}</div>
                  {vendor && (
                    <div className="text-neutral-600">
                      {vendor.address}
                      <br />
                      UP: {vendor.contact} · {vendor.phone}
                    </div>
                  )}
                </div>
                <div>
                  <div className="text-[10px] font-semibold tracking-wide text-neutral-500 uppercase">Kirim ke</div>
                  <div className="font-semibold">{values.warehouse}</div>
                  <div className="text-neutral-600">
                    {WAREHOUSE[values.warehouse]?.address}
                    <br />
                    {values.delivery}
                  </div>
                </div>
              </div>
              <PrintLayout.Table
                columns={[
                  { key: 'no', title: 'No', align: 'center', width: '6%' },
                  { key: 'item', title: 'Barang', render: (v, r) => (r.pr ? `${v} (${r.pr})` : v) },
                  { key: 'qty', title: 'Qty', align: 'right', width: '13%', render: (v, r) => `${v ?? 0} ${r.unit ?? ''}` },
                  { key: 'price', title: 'Harga satuan', align: 'right', width: '17%', render: (v) => rupiah(v ?? 0) },
                  { key: 'amount', title: 'Jumlah', align: 'right', width: '17%', render: rupiah },
                ]}
                data={lines.map((l, i) => ({ ...l, key: l.key ?? i, no: i + 1, amount: (l.qty ?? 0) * (l.price ?? 0) }))}
                summary={[
                  { label: 'Subtotal', value: rupiah(tax.subtotal) },
                  { label: 'PPN 11%', value: rupiah(tax.ppn) },
                  { label: 'Total', value: rupiah(tax.total), strong: true },
                ]}
              />
              <AmountInWords value={tax.total} lang="id" className="mt-2 text-[11px] italic" />
              <div className="mt-4 text-[11px]">
                <div className="font-semibold">Catatan</div>
                <div className="whitespace-pre-line text-neutral-600">{values.note}</div>
              </div>
            </PrintLayout>
          </div>
        </Modal>
      </Shell>
    </ConfigProvider>
  );
}
