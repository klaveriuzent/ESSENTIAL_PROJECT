/**
 * title: Perbandingan penawaran vendor
 * title.en: Vendor quotation comparison
 * description: Halaman perbandingan siap salin untuk satu permintaan penawaran (RFQ): DocumentHeader dengan status dan sisa waktu; Table dengan satu kolom per vendor (kolom barang tetap di kiri saat digeser) berisi harga satuan dan jumlah per barang, lalu total termasuk PPN, waktu kirim, termin bayar, garansi, masa berlaku, dan skor vendor. Nilai terbaik di setiap baris diberi latar hijau lewat onCell plus ikon dan teks, jadi artinya tidak hanya lewat warna. VendorScorecard.Compare menampilkan rapor ketiga vendor. Pemenang dipilih di Form (Radio dengan kartu selebar kolom); bila bukan harga terendah, alasan wajib diisi. Setelah diajukan, ApprovalFlow menampilkan rantai persetujuan (direktur ikut bila total di atas Rp 50 juta).
 * description.en: A ready-to-copy comparison page for one request for quotation (RFQ): DocumentHeader with the status and time left; a Table with one column per vendor (the item column stays on the left while scrolling) holding the unit price and amount per item, then the total including VAT, delivery time, payment terms, warranty, validity and vendor score. The best value in every row gets a green background through onCell plus an icon and text, so the meaning does not rely on color alone. VendorScorecard.Compare shows the three vendors' scorecards. The winner is picked in a Form (Radio options as full-width cards); when it is not the lowest price, a reason is required. Once submitted, ApprovalFlow shows the approval chain (the director joins when the total is above Rp 50 million).
 * iframe: 1250
 */
import { useMemo, useState } from 'react';
import {
  Alert,
  ApprovalFlow,
  Button,
  Card,
  Checkbox,
  Col,
  ConfigProvider,
  DocumentHeader,
  DownloadIcon,
  Form,
  Input,
  Radio,
  Row,
  SendIcon,
  SlaBadge,
  StarIcon,
  Table,
  Tag,
  UserPlusIcon,
  VendorScorecard,
  computeTax,
  idID,
  message,
} from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { NOW, QUOTATIONS, RFQ, SCORECARD_ID, SLA_ID, VENDOR, VENDOR_CRITERIA, formatDate, gradeOf, rupiah } from '../templates-shared/_data.js';

const DIRECTOR_LIMIT = 50_000_000;
const STATUS = {
  open: { label: 'Penawaran masuk', color: 'processing' },
  pending: { label: 'Menunggu approval', color: 'warning' },
};
const REASONS = ['Waktu kirim paling cepat', 'Skor vendor paling baik', 'Garansi lebih panjang', 'Termin bayar lebih longgar', 'Harga total paling rendah'];

/** Every quotation with its vendor, totals and score. */
const OFFERS = QUOTATIONS.map((q) => {
  const subtotal = RFQ.items.reduce((s, it) => s + it.qty * q.prices[it.key], 0);
  const vendor = VENDOR[q.vendor];
  return { ...q, name: vendor.name, vendorInfo: vendor, subtotal, total: computeTax(subtotal, { ppnRate: 0.11 }).total, score: vendor.score };
});
const OFFER = Object.fromEntries(OFFERS.map((o) => [o.vendor, o]));
const cheapest = OFFERS.reduce((a, b) => (b.total < a.total ? b : a));

/** Comparison rows: the items, then the terms. best: which value wins in the row. */
const ROWS = [
  ...RFQ.items.map((it) => ({ key: it.key, kind: 'item', label: it.item, sub: `${it.qty} ${it.unit}`, value: (o) => o.prices[it.key], best: 'min' })),
  { key: 'total', kind: 'total', label: 'Total termasuk PPN 11%', value: (o) => o.total, best: 'min' },
  { key: 'lead', kind: 'term', label: 'Waktu kirim', value: (o) => o.leadDays, best: 'min', show: (v) => `${v} hari` },
  { key: 'terms', kind: 'term', label: 'Termin bayar', value: (o) => o.terms, best: 'max', show: (v) => `${v} hari setelah invoice` },
  { key: 'warranty', kind: 'term', label: 'Garansi', value: (o) => o.warranty, best: 'max', show: (v) => `${v} bulan` },
  { key: 'valid', kind: 'term', label: 'Penawaran berlaku s.d.', value: (o) => o.validUntil, best: 'max', show: (v) => formatDate(v) },
  { key: 'score', kind: 'score', label: 'Skor vendor', value: (o) => o.score, best: 'max' },
].map((row) => {
  const values = OFFERS.map(row.value);
  return { ...row, bestValue: row.best === 'min' ? Math.min(...values) : Math.max(...values) };
});

function Best({ children }) {
  return (
    <span className="relative inline-flex items-center gap-1 font-semibold text-success-strong dark:text-success-light">
      <StarIcon className="size-3.5 shrink-0" aria-hidden="true" />
      {children}
      <span className="sr-only">(terbaik)</span>
    </span>
  );
}

export default function Demo() {
  const [form] = Form.useForm();
  const [winner, setWinner] = useState(OFFERS[2].vendor);
  const [submitted, setSubmitted] = useState(null);
  const chosen = OFFER[winner];
  const needsReason = winner !== cheapest.vendor;

  const approvers = useMemo(() => {
    const steps = [
      { title: 'Staf purchasing', approver: { name: 'Rina Kartika' }, status: submitted ? 'approved' : 'pending', time: submitted ? formatDate(NOW) : undefined, comment: submitted?.reason },
      { title: 'Manajer purchasing', approver: { name: 'Hadi Kusuma' }, status: submitted ? 'pending' : 'waiting' },
    ];
    if (chosen.total > DIRECTOR_LIMIT) steps.push({ title: 'Direktur keuangan', approver: { name: 'Agus Salim', description: `total di atas ${rupiah(DIRECTOR_LIMIT)}` }, status: 'waiting' });
    return steps;
  }, [chosen, submitted]);

  const submit = (values) => {
    const reason = [...(values.reasons ?? []), values.note].filter(Boolean).join('; ');
    setSubmitted({ vendor: winner, reason: reason || 'Harga total paling rendah' });
    message.success(`${chosen.name} diajukan sebagai pemenang`);
  };

  const columns = [
    {
      title: 'Barang / syarat',
      key: 'label',
      fixed: 'left',
      width: 200,
      render: (_, r) => (
        <span className="block">
          <span className={`block ${r.kind === 'item' ? '' : 'font-semibold'}`}>{r.label}</span>
          {r.sub && <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{r.sub}</span>}
        </span>
      ),
    },
    ...OFFERS.map((o) => ({
      title: (
        <span className="block">
          <span className="flex items-center gap-1.5">
            {o.name}
            {submitted?.vendor === o.vendor && <Tag color="success">Dipilih</Tag>}
          </span>
          <span className="block text-xs font-normal text-ink/65 dark:text-ink-dark/65">{o.number}</span>
        </span>
      ),
      key: o.vendor,
      width: 190,
      align: 'right',
      onCell: (r) => ({ className: r.value(o) === r.bestValue ? 'bg-success/10' : undefined }),
      render: (_, r) => {
        const v = r.value(o);
        const best = v === r.bestValue;
        if (r.kind === 'item') {
          const item = RFQ.items.find((it) => it.key === r.key);
          const price = v === 0 ? 'Gratis' : rupiah(v);
          return (
            <span className="block">
              <span className="block tabular-nums">{best ? <Best>{price}</Best> : price}</span>
              {v > 0 && <span className="block text-xs text-ink/65 tabular-nums dark:text-ink-dark/65">= {rupiah(v * item.qty)}</span>}
            </span>
          );
        }
        if (r.kind === 'score')
          return (
            <span className="inline-flex items-center gap-2">
              <span className="tabular-nums">{best ? <Best>{v.toLocaleString('id-ID')}</Best> : v.toLocaleString('id-ID')}</span>
              <VendorScorecard.Grade grade={gradeOf(v)} size="small" />
            </span>
          );
        const text = r.show ? r.show(v) : rupiah(v);
        return <span className={r.kind === 'total' ? 'text-base tabular-nums' : 'tabular-nums'}>{best ? <Best>{text}</Best> : text}</span>;
      },
    })),
  ];

  return (
    <ConfigProvider locale={idID}>
      <Shell active="rfq" title="Perbandingan penawaran" breadcrumb={[{ title: 'Purchase Order', href: '#' }, { title: 'Perbandingan penawaran', href: '#' }, { title: RFQ.number }]}>
        <DocumentHeader
          type="Permintaan penawaran"
          number={RFQ.number}
          title={`${RFQ.title} · ${RFQ.pr}`}
          status={submitted ? 'pending' : 'open'}
          statusTag={STATUS[submitted ? 'pending' : 'open']}
          actions={[
            { key: 'export', label: 'Ekspor perbandingan', icon: <DownloadIcon />, onClick: () => message.success('Perbandingan diekspor ke Excel') },
            { key: 'invite', label: 'Undang vendor lain', icon: <UserPlusIcon />, overflow: true, onClick: () => message.info('Pilih vendor yang diundang') },
          ]}
          meta={[
            { label: 'Pemohon', value: `${RFQ.requester} · ${RFQ.department}` },
            { label: 'Dikirim', value: formatDate(RFQ.sent) },
            { label: 'Penawaran masuk', value: `${OFFERS.length} dari ${OFFERS.length} vendor` },
            { label: 'Batas penawaran', value: <SlaBadge variant="text" start={RFQ.sent} deadline={RFQ.closes} locale={SLA_ID} /> },
          ]}
          className="mb-4 rounded-lg border"
        />

        <Card title="Perbandingan harga dan syarat" className="mb-4">
          <p className="mb-3 text-sm text-ink/65 dark:text-ink-dark/65">
            Harga per satuan, belum termasuk PPN. <StarIcon className="inline size-3.5 align-[-2px] text-success-strong dark:text-success-light" aria-hidden="true" /> Latar hijau dengan bintang = nilai terbaik di baris
            itu.
          </p>
          <Table
            rowKey="key"
            dataSource={ROWS}
            columns={columns}
            pagination={false}
            scroll={{ x: 'max-content' }}
            size="middle"
            rowClassName={(r) => (r.kind === 'total' ? 'bg-black/[0.03] font-semibold dark:bg-white/[0.04]' : '')}
          />
        </Card>

        <Row gutter={[16, 16]}>
          <Col span={24}>
            <Card title="Rapor vendor">
              <VendorScorecard.Compare vendors={OFFERS.map((o) => o.vendorInfo)} criteria={VENDOR_CRITERIA} locale={SCORECARD_ID} onSelect={(v) => message.info(`Buka profil ${v.name}`)} />
            </Card>
          </Col>
          <Col xs={24} xl={14}>
            <Card title="Keputusan" className="h-full">
              {submitted ? (
                <Alert type="success" showIcon className="mb-4" message={`${OFFER[submitted.vendor].name} diajukan sebagai pemenang`} description={`Alasan: ${submitted.reason}. PO dibuat setelah disetujui.`} />
              ) : (
                <Form form={form} layout="vertical" onFinish={submit} onFinishFailed={() => message.error('Lengkapi alasan memilih vendor ini')}>
                  <Form.Item label="Pemenang">
                    <Radio.Group
                      value={winner}
                      onChange={(e) => {
                        setWinner(e.target.value);
                        form.validateFields(['note']).catch(() => {});
                      }}
                      className="grid w-full gap-2"
                      classNames={{
                        item: 'flex w-full items-start gap-3 rounded-lg border border-line px-3 py-2.5 transition-colors hover:bg-black/[0.03] has-[:checked]:border-primary has-[:checked]:bg-primary/[0.06] dark:border-line-dark dark:hover:bg-white/[0.04]',
                      }}
                    >
                      {OFFERS.map((o) => (
                        <Radio key={o.vendor} value={o.vendor}>
                          <span className="block">
                            <span className="block font-medium">{o.name}</span>
                            <span className="block text-xs text-ink/65 dark:text-ink-dark/65">
                              {rupiah(o.total)} · kirim {o.leadDays} hari · skor {o.score.toLocaleString('id-ID')}
                              {o.vendor === cheapest.vendor && ' · harga terendah'}
                            </span>
                          </span>
                        </Radio>
                      ))}
                    </Radio.Group>
                  </Form.Item>
                  {needsReason && (
                    <p className="mb-3 rounded-md bg-warning/15 px-3 py-2 text-sm text-amber-800 dark:text-warning">
                      Lebih mahal {rupiah(chosen.total - cheapest.total)} dari {cheapest.name}; alasan wajib diisi.
                    </p>
                  )}
                  <Form.Item name="reasons" label="Alasan">
                    <Checkbox.Group options={REASONS} className="grid gap-1.5" />
                  </Form.Item>
                  <Form.Item
                    name="note"
                    label="Catatan untuk approver"
                    dependencies={['reasons']}
                    rules={[
                      {
                        validator: (_, v) => (!needsReason || v?.trim() || form.getFieldValue('reasons')?.length ? Promise.resolve() : Promise.reject(new Error('Pilih alasan atau tulis catatan'))),
                      },
                    ]}
                  >
                    <Input.TextArea rows={3} maxLength={500} showCount placeholder="mis. Pelatihan mulai bulan depan, butuh barang dalam dua minggu" />
                  </Form.Item>
                </Form>
              )}
              {!submitted && (
                <div className="flex justify-end">
                  <Button type="primary" icon={<SendIcon />} onClick={() => form.submit()}>
                    Ajukan pemenang
                  </Button>
                </div>
              )}
            </Card>
          </Col>
          <Col xs={24} xl={10}>
            <Card title="Persetujuan" className="h-full">
              <ApprovalFlow items={approvers} locale={{ waiting: 'Belum diajukan', pending: 'Menunggu' }} />
            </Card>
          </Col>
        </Row>
      </Shell>
    </ConfigProvider>
  );
}
