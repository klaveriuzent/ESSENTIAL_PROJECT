/**
 * title: Form reimbursement
 * title.en: Reimbursement claim form
 * description: Halaman klaim biaya karyawan siap salin: data karyawan di kepala halaman, isian klaim per Card, baris biaya (tanggal, kategori, keterangan, jumlah, foto struk lewat Upload) dengan peringatan batas kebijakan per kategori, tombol Baca struk yang membuka ExtractReview di Drawer lalu menambah baris dari field yang diterima, ringkasan TaxSummary (total klaim dikurangi uang muka, dengan terbilang), dan rantai persetujuan ApprovalFlow yang menyesuaikan nilai klaim. Ajukan memvalidasi isian dan setiap baris (struk wajib); Simpan draf tidak.
 * description.en: A ready-to-copy employee expense claim page: employee details in the page header, claim fields in Cards, expense lines (date, category, description, amount, receipt photo through Upload) with a per-category policy limit warning, a Read receipt button that opens ExtractReview in a Drawer and adds a line from the accepted fields, a TaxSummary summary (claim total minus the cash advance, with the amount in words), and an ApprovalFlow chain that follows the claim value. Submit validates the fields and every line (a receipt is required); Save draft does not.
 * iframe: 1000
 */
import { useState } from 'react';
import { Alert, ApprovalFlow, Avatar, Button, CameraIcon, Card, Col, CurrencyInput, DatePicker, Descriptions, Drawer, ExtractReview, Form, Input, PlusIcon, Radio, Row, SaveIcon, ScanLineIcon, Select, SendIcon, Tag, TaxSummary, Trash2Icon, Upload, initialsOf, message } from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { formatDate, rupiah } from '../templates-shared/_data.js';
import { EMPLOYEE, FIN_APP, FIN_MENU, FIN_NOTIFICATIONS } from '../templates-fin-shared/_menu.jsx';
import { CASH_ADVANCE, CLAIM_CATEGORIES, CLAIM_LINES, COST_CENTERS, LOCATIONS, EXTRACT_ID, RECEIPT_FIELDS, RECEIPT_SRC, TODAY } from '../templates-fin-shared/_data.js';

/** Claims above this need the finance director as well. */
const DIRECTOR_LIMIT = 5_000_000;
const limitOf = (category) => CLAIM_CATEGORIES.find((c) => c.value === category)?.limit ?? 0;

/** What is still missing on a line, as short texts (empty = complete). */
function problemsOf(line) {
  const out = [];
  if (!line.date) out.push('tanggal');
  if (!line.category) out.push('kategori');
  if (!line.description || line.description.trim().length < 3) out.push('keterangan');
  if (!(line.amount > 0)) out.push('jumlah');
  if (!line.receipt?.length) out.push('struk');
  return out;
}

/** One expense line: fields in a responsive grid, the receipt upload and the policy check below. */
function ClaimLine({ line, index, showErrors, onChange, onRemove, canRemove }) {
  const n = index + 1;
  const set = (patch) => onChange({ ...line, ...patch });
  const problems = showErrors ? problemsOf(line) : [];
  const bad = (f) => (problems.includes(f) ? 'error' : undefined);
  const limit = limitOf(line.category);
  const over = limit > 0 && line.amount > limit;
  const label = 'mb-1 block text-xs font-medium text-ink/65 dark:text-ink-dark/65';

  return (
    <li className="rounded-lg border border-line p-3 dark:border-line-dark" aria-label={`Baris biaya ${n}`}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <span className={label}>Tanggal</span>
          <DatePicker value={line.date} onChange={(v) => set({ date: v })} max={TODAY} status={bad('date')} placeholder="Pilih tanggal" className="w-full" aria-label={`Tanggal baris ${n}`} />
        </div>
        <div>
          <span className={label}>Kategori</span>
          <Select value={line.category} onChange={(v) => set({ category: v })} options={CLAIM_CATEGORIES} status={bad('category')} placeholder="Pilih kategori" className="w-full" aria-label={`Kategori baris ${n}`} />
        </div>
        <div>
          <span className={label}>Jumlah</span>
          <CurrencyInput value={line.amount ?? null} onChange={(v) => set({ amount: v })} min={0} status={bad('amount')} className="w-full" aria-label={`Jumlah baris ${n}`} />
        </div>
        <div className="sm:col-span-3">
          <span className={label}>Keterangan</span>
          <Input value={line.description} onChange={(e) => set({ description: e.target.value })} status={bad('description')} placeholder="mis. Taksi ke kantor pelanggan" maxLength={80} aria-label={`Keterangan baris ${n}`} />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-start gap-2">
        <Upload
          className="min-w-0 flex-1"
          fileList={line.receipt}
          onChange={({ fileList }) => set({ receipt: fileList })}
          beforeUpload={() => false}
          maxCount={1}
          accept="image/*,.pdf"
        >
          <Button size="small" icon={<CameraIcon />} danger={!!bad('receipt')} aria-label={`Foto struk baris ${n}`}>
            {line.receipt?.length ? 'Ganti struk' : 'Foto struk'}
          </Button>
        </Upload>
        <Button size="small" type="text" danger icon={<Trash2Icon />} disabled={!canRemove} onClick={onRemove} aria-label={`Hapus baris ${n}`} />
      </div>
      {over && (
        <Tag color="warning" className="mt-2 whitespace-normal">
          Lewat batas {rupiah(limit)}, perlu alasan di catatan
        </Tag>
      )}
      {problems.length > 0 && (
        <p className="mt-2 text-xs text-danger-strong dark:text-danger-light" role="alert">
          Lengkapi {problems.join(', ')}
        </p>
      )}
    </li>
  );
}

export default function Demo() {
  const [form] = Form.useForm();
  const [lines, setLines] = useState(CLAIM_LINES);
  const [advance, setAdvance] = useState(CASH_ADVANCE);
  const [tried, setTried] = useState(false);
  const [reading, setReading] = useState(false);
  const [sent, setSent] = useState(null);

  const total = lines.reduce((s, l) => s + (l.amount || 0), 0);
  const net = Math.max(0, total - (advance || 0));
  const incomplete = lines.filter((l) => problemsOf(l).length).length;
  const overLimit = lines.filter((l) => limitOf(l.category) > 0 && l.amount > limitOf(l.category)).length;

  const updateLine = (key, next) => setLines((list) => list.map((l) => (l.key === key ? next : l)));
  const addLine = (patch = {}) => setLines((list) => [...list, { key: Math.max(0, ...list.map((l) => l.key)) + 1, date: TODAY, receipt: [], ...patch }]);

  const fromReceipt = (values) => {
    addLine({
      date: values.date ?? TODAY,
      category: values.category,
      description: [values.description, values.items].filter(Boolean).join(' · '),
      amount: Number(values.amount) || null,
      receipt: [{ uid: `scan-${Date.now()}`, name: 'struk-rumah-makan.jpg', status: 'done' }],
    });
    setReading(false);
    message.success('Baris biaya ditambahkan dari struk');
  };

  const submit = (values) => {
    if (incomplete) {
      message.error(`${incomplete} baris biaya belum lengkap`);
      document.getElementById('claim-lines')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    setSent({ ...values, net });
    message.success('Klaim diajukan ke atasan');
    window.scrollTo({ top: 0 });
  };

  const submitted = !!sent;
  const approval = [
    { title: 'Pemohon', approver: { name: EMPLOYEE.name, description: EMPLOYEE.description }, status: submitted ? 'approved' : 'waiting', time: submitted ? formatDate(TODAY) : undefined },
    { title: 'Atasan langsung', approver: { name: 'Sari Dewi', description: 'Manajer Penjualan' }, status: submitted ? 'pending' : 'waiting' },
    { title: 'Verifikasi keuangan', approver: { name: 'Lestari Wulandari', description: 'Staf Keuangan' }, status: 'waiting' },
    total > DIRECTOR_LIMIT
      ? { title: 'Direktur keuangan', approver: { name: 'Agus Salim' }, status: 'waiting' }
      : { title: 'Direktur keuangan', approver: { name: 'Agus Salim' }, status: 'skipped', comment: `Hanya untuk klaim di atas ${rupiah(DIRECTOR_LIMIT)}` },
  ];

  return (
    <Shell
      app={FIN_APP}
      menu={FIN_MENU}
      user={EMPLOYEE}
      notifications={FIN_NOTIFICATIONS}
      active="reimburse-new"
      title="Ajukan reimbursement"
      breadcrumb={[{ title: 'Reimbursement', href: '#' }, { title: 'Ajukan klaim' }]}
    >
      {sent && (
        <Alert
          type="success"
          showIcon
          className="mb-4"
          message={`Klaim "${sent.title}" diajukan`}
          description={`${rupiah(sent.net)} akan ditransfer setelah disetujui Sari Dewi dan diverifikasi keuangan.`}
          closable
          onClose={() => setSent(null)}
        />
      )}

      <Card className="mb-4">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar size="large" variant="gradient">
            {initialsOf(EMPLOYEE.name)}
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold">{EMPLOYEE.name}</h2>
              <Tag color={submitted ? 'processing' : 'default'}>{submitted ? 'Diajukan' : 'Draf'}</Tag>
            </div>
            <p className="text-sm text-ink/65 dark:text-ink-dark/65">RB-2026-0324 · NIK 2019-0412 · {EMPLOYEE.description}</p>
          </div>
          <Descriptions
            className="w-full sm:w-auto"
            size="small"
            column={1}
            items={[
              { label: 'Rekening', children: 'Bank A ···5531' },
              { label: 'Sisa uang muka', children: rupiah(CASH_ADVANCE) },
            ]}
          />
        </div>
      </Card>

      <Form
        form={form}
        layout="vertical"
        requiredMark
        initialValues={{ purpose: 'Perjalanan dinas', costCenter: 'CC-120', location: 'Cabang Jakarta', advance: CASH_ADVANCE }}
        onValuesChange={(changed) => 'advance' in changed && setAdvance(changed.advance ?? 0)}
        onFinish={submit}
        onFinishFailed={() => message.error('Periksa isian yang ditandai merah')}
      >
        <Row gutter={[16, 16]}>
          <Col xs={24} xl={16}>
            <Card title="Informasi klaim" className="mb-4">
              <Row gutter={16}>
                <Col span={24}>
                  <Form.Item name="purpose" label="Jenis klaim">
                    <Radio.Group options={['Perjalanan dinas', 'Operasional', 'Jamuan pelanggan']} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="title" label="Judul klaim" rules={[{ required: true, message: 'Judul wajib diisi' }, { min: 5, message: 'Minimal 5 karakter' }]}>
                    <Input placeholder="mis. Kunjungan pelanggan Bandung" maxLength={80} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="costCenter" label="Cost center" rules={[{ required: true, message: 'Pilih cost center' }]}>
                    <Select placeholder="Pilih cost center" showSearch options={COST_CENTERS} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="location" label="Lokasi kerja" rules={[{ required: true, message: 'Pilih lokasi' }]}>
                    <Select placeholder="Pilih lokasi" options={LOCATIONS.map((l) => ({ label: l, value: l }))} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="advance" label="Uang muka yang dipakai" extra="Dikurangkan dari total klaim">
                    <CurrencyInput min={0} max={CASH_ADVANCE} className="w-full" />
                  </Form.Item>
                </Col>
              </Row>
            </Card>

            <div id="claim-lines" className="scroll-mt-4">
              <Card
                title="Rincian biaya"
                className="mb-4"
                extra={
                  <Button size="small" icon={<ScanLineIcon />} onClick={() => setReading(true)}>
                    Baca struk
                  </Button>
                }
              >
                <ol className="grid gap-3">
                  {lines.map((line, i) => (
                    <ClaimLine
                      key={line.key}
                      line={line}
                      index={i}
                      showErrors={tried}
                      canRemove={lines.length > 1}
                      onChange={(next) => updateLine(line.key, next)}
                      onRemove={() => setLines((list) => list.filter((l) => l.key !== line.key))}
                    />
                  ))}
                </ol>
                <Button type="dashed" block icon={<PlusIcon />} className="mt-3" onClick={() => addLine()}>
                  Tambah baris
                </Button>
              </Card>
            </div>

            <Card title="Catatan" className="mb-4">
              <Form.Item
                name="note"
                label="Catatan untuk atasan"
                rules={[{ required: overLimit > 0, message: 'Jelaskan biaya yang lewat batas kebijakan' }]}
                extra={overLimit > 0 ? `${overLimit} baris lewat batas kebijakan, jelaskan alasannya.` : undefined}
              >
                <Input.TextArea rows={3} maxLength={500} showCount placeholder="Tujuan perjalanan, pelanggan yang dikunjungi, dan lainnya" />
              </Form.Item>
            </Card>
          </Col>

          <Col xs={24} xl={8}>
            <Card title="Ringkasan" className="mb-4">
              <dl className="mb-3 grid grid-cols-2 gap-2 text-sm">
                <dt className="text-ink/65 dark:text-ink-dark/65">Baris biaya</dt>
                <dd className="text-right tabular-nums">{lines.length}</dd>
                <dt className="text-ink/65 dark:text-ink-dark/65">Struk terlampir</dt>
                <dd className="text-right tabular-nums">
                  {lines.filter((l) => l.receipt?.length).length} / {lines.length}
                </dd>
              </dl>
              <TaxSummary
                lines={lines.map((l) => ({ amount: l.amount || 0 }))}
                ppnRate={0}
                discount={Math.min(advance || 0, total)}
                inWords="total"
                wordsProps={{ lang: 'id' }}
                locale={{ subtotal: 'Total klaim', discount: 'Uang muka', net: 'Ditransfer', total: 'Ditransfer', inWords: 'Terbilang' }}
              />
            </Card>
            <Card title="Persetujuan" className="mb-4">
              <ApprovalFlow items={approval} locale={{ approved: 'Disetujui', rejected: 'Ditolak', revision: 'Revisi', pending: 'Menunggu', waiting: 'Belum', skipped: 'Dilewati' }} />
            </Card>
            <Alert
              type="info"
              showIcon
              message="Kebijakan klaim"
              description="Struk wajib untuk setiap baris. Batas: makan Rp 150.000, hotel Rp 900.000 per malam. Klaim diajukan paling lambat 30 hari setelah tanggal biaya."
            />
          </Col>
        </Row>

        {/* action bar stuck to the bottom of the window while the form scrolls */}
        <div className="sticky bottom-0 z-10 -mx-4 mt-4 flex flex-wrap items-center gap-3 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur dark:border-line-dark dark:bg-surface-dark/95">
          <span className="text-sm text-ink/65 dark:text-ink-dark/65">
            Ditransfer <strong className="ml-1 text-base text-ink tabular-nums dark:text-ink-dark">{rupiah(net)}</strong>
          </span>
          <span className="ml-auto flex flex-wrap gap-2">
            <Button icon={<SaveIcon />} onClick={() => message.success('Draf klaim disimpan')}>
              Simpan draf
            </Button>
            <Button type="primary" htmlType="submit" icon={<SendIcon />} disabled={submitted} onClick={() => setTried(true)}>
              Ajukan
            </Button>
          </span>
        </div>
      </Form>

      <Drawer open={reading} onClose={() => setReading(false)} title="Baca struk" width={980} destroyOnHidden>
        <p className="mb-3 text-sm text-ink/65 dark:text-ink-dark/65">Periksa hasil baca foto struk, lalu pakai field yang benar untuk menambah satu baris biaya.</p>
        <ExtractReview document={{ src: RECEIPT_SRC, alt: 'Foto struk Rumah Makan Sierra' }} fields={RECEIPT_FIELDS} threshold={0.85} previewHeight={460} locale={EXTRACT_ID} onSubmit={fromReceipt} />
      </Drawer>
    </Shell>
  );
}
