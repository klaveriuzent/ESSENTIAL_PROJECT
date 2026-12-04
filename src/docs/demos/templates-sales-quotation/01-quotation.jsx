/**
 * title: Form penawaran harga
 * title.en: Quotation form
 * description: Halaman penawaran siap salin: DocumentHeader dengan nomor, status, dan aksi (pratinjau cetak, simpan draf, kirim); pelanggan lewat Select dengan pencarian lalu kontak dan termin bayarnya tampil; tanggal berlaku; LineItems yang mengisi harga daftar saat produk dipilih; diskon persen; TaxSummary dengan PPN 11% dan terbilang; serta syarat dan ketentuan. Diskon di atas 10% butuh approval: resolveApprovalMatrix memilih approver dari matriks diskon dan ApprovalFlow menampilkannya, tombol Kirim berubah menjadi Ajukan approval. Pratinjau cetak membuka PrintLayout di Modal.
 * description.en: A ready-to-copy quotation page: DocumentHeader with the number, status and actions (print preview, save draft, send); the customer through a searchable Select, then its contact and payment terms show; a validity date; LineItems that fills the list price when a product is picked; a percent discount; TaxSummary with PPN 11% and the amount in words; and terms and conditions. A discount above 10% needs approval: resolveApprovalMatrix picks the approvers from the discount matrix and ApprovalFlow shows them, and Send becomes Submit for approval. Print preview opens PrintLayout in a Modal.
 * iframe: 1100
 */
import { useMemo, useState } from 'react';
import { Printer, Save, Send } from 'lucide-react';
import { Alert, ApprovalFlow, AmountInWords, Card, Col, DatePicker, Descriptions, DocumentHeader, Empty, Form, Input, InputNumber, LineItems, Modal, PrintLayout, Row, Select, TaxSummary, computeTax, message, resolveApprovalMatrix } from '@/components';
import { SALES_USER, SalesShell } from '../templates-sales-shared/_menu.jsx';
import { CUSTOMERS, DEALS, DISCOUNT_MATRIX, PRODUCTS } from '../templates-sales-shared/_data.js';
import { NOW, formatDate, rupiah } from '../templates-shared/_data.js';

const DAY = 864e5;
const TODAY = new Date(NOW).toISOString().slice(0, 10);
const NUMBER = 'QUO-2026-0087';
const PRODUCT = Object.fromEntries(PRODUCTS.map((p) => [p.name, p]));
const CUSTOMER = Object.fromEntries(CUSTOMERS.map((c) => [c.name, c]));
const DISCOUNT_LIMIT = 10;
const STATUS = {
  draft: { label: 'Draf', color: 'default' },
  pending: { label: 'Menunggu approval', color: 'warning' },
  sent: { label: 'Terkirim', color: 'success' },
};
const TERMS = [
  'Harga dalam Rupiah, belum termasuk PPN 11%.',
  'Pengiriman 14 hari kerja setelah PO diterima.',
  'Garansi produk 12 bulan sejak serah terima.',
  'Penawaran berlaku sampai tanggal yang tercantum.',
].join('\n');
const LINE_UNITS = ['Unit', 'Box', 'Paket', 'Lot', 'Tahun', 'Sesi'];

const INITIAL = {
  customer: 'PT Alfa Komputer',
  deal: 'DL-0310',
  validUntil: new Date(NOW + 30 * DAY).toISOString().slice(0, 10),
  payment: 30,
  discount: 12,
  terms: TERMS,
  lines: [
    { key: 1, item: 'Produk A', qty: 8, unit: 'Unit', price: 4_250_000 },
    { key: 2, item: 'Jasa Instalasi', qty: 1, unit: 'Lot', price: 3_500_000 },
    { key: 3, item: 'Kontrak Perawatan Tahunan', qty: 1, unit: 'Tahun', price: 9_600_000 },
  ],
};

/** Lines with a known product but no price yet get the list price and unit. */
const withListPrices = (lines) => (lines ?? []).map((l) => (PRODUCT[l.item] && l.price == null ? { ...l, price: PRODUCT[l.item].price, unit: PRODUCT[l.item].unit } : l));

const linesRule = {
  validator: (_, lines) => {
    const list = lines ?? [];
    if (!list.length) return Promise.reject(new Error('Tambahkan minimal satu produk'));
    if (list.some((l) => !l.item || !(l.qty > 0) || !(l.price > 0))) return Promise.reject(new Error('Setiap baris perlu produk, qty, dan harga'));
    return Promise.resolve();
  },
};

const TAX_LOCALE = { subtotal: 'Subtotal', discount: 'Diskon', ppn: 'PPN', total: 'Total penawaran', inWords: 'Terbilang' };

export default function Demo() {
  const [form] = Form.useForm();
  const [values, setValues] = useState(INITIAL);
  const [status, setStatus] = useState('draft');
  const [preview, setPreview] = useState(false);

  const customer = CUSTOMER[values.customer];
  const discount = values.discount ?? 0;
  const tax = useMemo(() => computeTax(values.lines ?? [], { ppnRate: 0.11, discount: discount / 100, discountType: 'percent' }), [values.lines, discount]);
  const approvers = useMemo(
    () =>
      resolveApprovalMatrix(DISCOUNT_MATRIX, { amount: discount }, { anyJoin: ' atau ' }).map((it) => ({
        ...it,
        status: status === 'pending' ? undefined : 'waiting',
        approver: { ...it.approver, description: it.mode === 'any' ? 'cukup salah satu' : undefined },
      })),
    [discount, status]
  );
  const needsApproval = approvers.length > 0;

  const onValuesChange = (changed, all) => {
    if (changed.lines) {
      const filled = withListPrices(changed.lines);
      if (filled.some((l, i) => l !== changed.lines[i])) form.setFieldValue('lines', filled);
      all = { ...all, lines: filled };
    }
    if (changed.customer && CUSTOMER[changed.customer]) form.setFieldValue('payment', CUSTOMER[changed.customer].terms);
    setValues({ ...all, payment: changed.customer ? (CUSTOMER[changed.customer]?.terms ?? all.payment) : all.payment });
    if (status !== 'draft') setStatus('draft');
  };

  const send = async () => {
    try {
      await form.validateFields();
    } catch {
      message.error('Periksa isian yang ditandai merah');
      return;
    }
    setStatus(needsApproval ? 'pending' : 'sent');
    message.success(needsApproval ? `Diskon ${discount}% diajukan ke ${approvers[0].approver.name}` : `Penawaran dikirim ke ${values.customer}`);
    window.scrollTo({ top: 0 });
  };

  const actions = [
    { key: 'preview', label: 'Pratinjau cetak', icon: <Printer />, onClick: () => setPreview(true) },
    { key: 'draft', label: 'Simpan draf', icon: <Save />, onClick: () => message.success('Draf disimpan') },
    { key: 'send', label: needsApproval ? 'Ajukan approval' : 'Kirim ke pelanggan', type: 'primary', icon: <Send />, disabled: status !== 'draft', onClick: send },
  ];

  return (
    <SalesShell active="quotation-new" title="Buat penawaran" breadcrumb={[{ title: 'Penawaran', href: '#' }, { title: NUMBER }]}>
      <DocumentHeader
        type="Penawaran harga"
        number={NUMBER}
        title={values.customer ? `untuk ${values.customer}` : 'Pelanggan belum dipilih'}
        status={status}
        statusTag={STATUS[status]}
        actions={actions}
        meta={[
          { label: 'Dibuat oleh', value: SALES_USER.name },
          { label: 'Tanggal', value: formatDate(NOW) },
          { label: 'Berlaku s.d.', value: values.validUntil ? formatDate(values.validUntil) : '-' },
          { label: 'Total', value: rupiah(tax.total) },
        ]}
        className="mb-4 rounded-lg border"
      />

      {status === 'pending' && <Alert type="warning" showIcon className="mb-4" message="Menunggu approval diskon" description={`Penawaran dikirim ke pelanggan setelah diskon ${discount}% disetujui.`} />}
      {status === 'sent' && <Alert type="success" showIcon className="mb-4" message={`Penawaran terkirim ke ${values.customer}`} description={`Ke ${customer?.contact ?? 'kontak pelanggan'} · berlaku sampai ${formatDate(values.validUntil)}.`} />}

      <Form form={form} layout="vertical" requiredMark initialValues={INITIAL} onValuesChange={onValuesChange}>
        <Row gutter={[16, 16]}>
          <Col xs={24} xl={16}>
            <Card title="Pelanggan" className="h-full">
              <Row gutter={16}>
                <Col xs={24} md={12}>
                  <Form.Item name="customer" label="Pelanggan" rules={[{ required: true, message: 'Pilih pelanggan' }]}>
                    <Select showSearch placeholder="Cari nama pelanggan" options={CUSTOMERS.map((c) => ({ label: c.name, value: c.name }))} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="deal" label="Deal terkait" extra="Opsional, menghubungkan penawaran ke pipeline">
                    <Select allowClear placeholder="Pilih deal" options={DEALS.filter((d) => d.customer === values.customer).map((d) => ({ label: `${d.key} · ${d.title}`, value: d.key }))} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="validUntil" label="Berlaku sampai" rules={[{ required: true, message: 'Isi tanggal berlaku' }]}>
                    <DatePicker min={TODAY} placeholder="Pilih tanggal" className="w-full" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="payment" label="Termin pembayaran">
                    <Select options={[0, 14, 30, 45, 60].map((d) => ({ label: d ? `${d} hari setelah invoice` : 'Tunai di muka', value: d }))} />
                  </Form.Item>
                </Col>
              </Row>
              {customer && (
                <Descriptions
                  size="small"
                  column={{ xs: 1, sm: 3 }}
                  items={[
                    { label: 'Kontak', children: customer.contact },
                    { label: 'Segmen', children: customer.segment },
                    { label: 'Kota', children: customer.city },
                  ]}
                />
              )}
            </Card>
          </Col>
          <Col xs={24} xl={8}>
            <Card title="Approval diskon" className="h-full">
              {needsApproval ? (
                <>
                  <p className="mb-4 text-sm text-ink/75 dark:text-ink-dark/75">
                    Diskon <strong className="tabular-nums">{discount}%</strong> ({rupiah(tax.discount)}) melewati batas {DISCOUNT_LIMIT}%. Penawaran dikirim setelah disetujui:
                  </p>
                  <ApprovalFlow items={approvers} locale={{ waiting: 'Belum diajukan', pending: 'Menunggu' }} />
                </>
              ) : (
                <Empty description={`Diskon ${discount}% tidak perlu approval`} />
              )}
            </Card>
          </Col>
          <Col span={24}>
            <Card title="Produk & layanan">
              <Form.Item name="lines" rules={[linesRule]}>
                <LineItems itemOptions={PRODUCTS.map((p) => ({ label: p.name, value: p.name }))} units={LINE_UNITS} summary={false} />
              </Form.Item>
              <div className="mt-2 grid gap-6 md:grid-cols-[14rem_minmax(0,1fr)]">
                <Form.Item name="discount" label="Diskon" extra={`Di atas ${DISCOUNT_LIMIT}% perlu approval`}>
                  <InputNumber min={0} max={40} step={1} addonAfter="%" className="w-full" />
                </Form.Item>
                <div className="w-full md:ml-auto md:max-w-md">
                  <TaxSummary lines={values.lines ?? []} ppnRate={0.11} discount={discount / 100} discountType="percent" inWords="total" locale={TAX_LOCALE} />
                </div>
              </div>
            </Card>
          </Col>
          <Col span={24}>
            <Card title="Syarat & ketentuan">
              <Form.Item name="terms" label="Ditampilkan di bawah penawaran">
                <Input.TextArea rows={5} maxLength={800} showCount />
              </Form.Item>
              <Form.Item name="note" label="Catatan internal" extra="Tidak dicetak, hanya terlihat oleh tim penjualan">
                <Input.TextArea rows={2} maxLength={300} placeholder="mis. pelanggan minta pengiriman bertahap" />
              </Form.Item>
            </Card>
          </Col>
        </Row>
      </Form>

      <Modal open={preview} title="Pratinjau cetak" width={900} footer={null} onCancel={() => setPreview(false)}>
        <div className="overflow-x-auto">
          <PrintLayout
            company={{ name: 'PT Contoh Sejahtera', address: 'Jl. Contoh Raya No. 1, Jakarta 10110', contact: 'Telp. (021) 555 0100 · sales@contoh.example' }}
            title="PENAWARAN HARGA"
            number={NUMBER}
            meta={[
              { label: 'Tanggal', value: formatDate(NOW) },
              { label: 'Berlaku s.d.', value: values.validUntil ? formatDate(values.validUntil) : '-' },
              { label: 'Termin', value: values.payment ? `${values.payment} hari` : 'Tunai' },
            ]}
            footerNote={NUMBER}
            signatures={[
              { role: 'Hormat kami', name: SALES_USER.name, title: 'Account Manager' },
              { role: 'Disetujui pelanggan', title: values.customer },
            ]}
            footer="Penawaran ini dibuat melalui sistem dan sah tanpa tanda tangan basah."
          >
            <div className="mb-4">
              <div className="text-[10px] font-semibold tracking-wide text-neutral-500 uppercase">Kepada</div>
              <div className="font-semibold">{values.customer}</div>
              {customer && (
                <div className="text-neutral-600">
                  UP: {customer.contact} · {customer.city}
                </div>
              )}
            </div>
            <PrintLayout.Table
              columns={[
                { key: 'no', title: 'No', align: 'center', width: '7%' },
                { key: 'item', title: 'Produk / layanan' },
                { key: 'qty', title: 'Qty', align: 'right', width: '12%', render: (v, r) => `${v ?? 0} ${r.unit ?? ''}` },
                { key: 'price', title: 'Harga satuan', align: 'right', width: '18%', render: (v) => rupiah(v ?? 0) },
                { key: 'amount', title: 'Jumlah', align: 'right', width: '18%', render: rupiah },
              ]}
              data={(values.lines ?? []).map((l, i) => ({ ...l, key: l.key ?? i, no: i + 1, amount: (l.qty ?? 0) * (l.price ?? 0) }))}
              summary={[
                { label: 'Subtotal', value: rupiah(tax.subtotal) },
                ...(tax.discount ? [{ label: `Diskon ${discount}%`, value: `− ${rupiah(tax.discount)}` }] : []),
                { label: 'PPN 11%', value: rupiah(tax.ppn) },
                { label: 'Total', value: rupiah(tax.total), strong: true },
              ]}
            />
            <AmountInWords value={tax.total} lang="id" className="mt-2 text-[11px] italic" />
            <div className="mt-4 text-[11px]">
              <div className="font-semibold">Syarat & ketentuan</div>
              <div className="whitespace-pre-line text-neutral-600">{values.terms}</div>
            </div>
          </PrintLayout>
        </div>
      </Modal>
    </SalesShell>
  );
}
