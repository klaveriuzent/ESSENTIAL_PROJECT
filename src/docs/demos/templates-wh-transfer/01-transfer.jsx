/**
 * title: Transfer antar gudang
 * title.en: Warehouse transfer
 * description: Halaman transfer barang siap salin: kepala dokumen dengan status dan tahapan (Steps: dibuat, disetujui, dalam perjalanan, diterima) beserta tombol langkah berikutnya, Form gudang asal dan tujuan (tujuan tidak boleh sama dengan asal), tanggal kirim, kendaraan dan sopir, lalu daftar barang di EditableGrid: kode dipilih dari stok gudang asal, nama dan stok tersedia terisi sendiri, dan qty melebihi stok tersedia ditandai merah. Di kanan ada ringkasan dan riwayat (Timeline); di bawah, pratinjau surat jalan PrintLayout A5 mendatar yang ikut berubah saat form diisi dan bisa langsung dicetak.
 * description.en: A ready-to-copy goods transfer page: a document header with status and stages (Steps: created, approved, in transit, received) and the next-step button, a Form for source and destination warehouse (the destination cannot be the source), ship date, vehicle and driver, then the items in an EditableGrid: the code is picked from the source warehouse stock, the name and available stock fill in by themselves, and a quantity above the available stock is marked red. On the right a summary and history (Timeline); below, an A5 landscape PrintLayout delivery note preview that follows the form as it is filled and prints right away.
 * iframe: 1500
 */
import { useMemo, useState } from 'react';
import { Alert, ArrowRightIcon, Button, Card, Col, ConfigProvider, DatePicker, Descriptions, EditableGrid, Form, Input, PackageCheckIcon, PrintLayout, Row, SaveIcon, Select, SendIcon, Steps, Tag, Timeline, TruckIcon, idID, message } from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { WH_APP, WH_MENU, WH_NOTIFICATIONS, WH_USER } from '../templates-wh-shared/_menu.jsx';
import { DAY_MS, ITEMS, NOW, WAREHOUSES, formatDate, qty, warehouseName } from '../templates-wh-shared/_data.js';

const NUMBER = 'TRF-2026-0087';
const TODAY = new Date(NOW).toISOString().slice(0, 10);
const STAGES = [
  { title: 'Dibuat', tag: 'default', label: 'Draf' },
  { title: 'Disetujui', tag: 'processing', label: 'Disetujui' },
  { title: 'Dalam perjalanan', tag: 'warning', label: 'Dalam perjalanan' },
  { title: 'Diterima', tag: 'success', label: 'Diterima' },
];
const WAREHOUSE_OPTIONS = WAREHOUSES.map((w) => ({ label: w.title, value: w.key }));
const byCode = new Map(ITEMS.map((i) => [i.code, i]));

const COMPANY = {
  name: 'PT Contoh Sejahtera',
  address: 'Jl. Industri Raya No. 12, Bekasi 17530',
  contact: 'Telp. (021) 555 0123 · gudang@contoh.example',
  logo: (
    <svg viewBox="0 0 48 48" className="size-12 shrink-0" aria-hidden="true">
      <rect width="48" height="48" rx="10" fill="#1e3a8a" />
      <path d="M12 20 24 13l12 7v15H12Z" fill="#93c5fd" />
      <path d="M19 35v-8h10v8" fill="#1e3a8a" />
    </svg>
  ),
};
const PRINT_LOCALE = { print: 'Cetak surat jalan', pageText: (p, n) => ['Halaman ', p, ' dari ', n], hint: 'Yang dicetak hanya surat jalan ini.', signedBy: 'Nama', date: 'Tanggal' };

/** Fills name, unit and the stock available at the source warehouse from the item code. */
const fillLine = (line, source) => {
  const item = byCode.get(line.code);
  const atSource = item && item.warehouse === source;
  return { ...line, name: item?.name ?? null, unit: item?.unit ?? null, available: atSource ? item.available : item ? 0 : null };
};

const FIRST_LINES = ['BRG-1002', 'BRG-1004', 'BRG-1009', 'BRG-1016'].map((code, i) => fillLine({ key: `l${i}`, code, qty: [20, 40, 12, 30][i], note: i === 1 ? '2 koli' : null }, 'GP'));

export default function Demo() {
  const [form] = Form.useForm();
  const [header, setHeader] = useState({ source: 'GP', destination: 'JKT', shipDate: TODAY, vehicle: 'B 9512 KQA', driver: 'Yusuf Hidayat', note: 'Untuk stok promosi akhir tahun cabang Jakarta.' });
  const [lines, setLines] = useState(FIRST_LINES);
  const [problems, setProblems] = useState(0);
  const [stage, setStage] = useState(0);
  const [history, setHistory] = useState([{ color: 'gray', children: `Dibuat oleh Dimas Wicaksono · ${formatDate(NOW - DAY_MS)}` }]);
  const locked = stage > 0;

  const codeOptions = useMemo(() => ITEMS.filter((i) => i.warehouse === header.source && i.available > 0).map((i) => ({ label: i.code, value: i.code })), [header.source]);
  const columns = [
    { key: 'code', title: 'Kode', type: 'select', width: 120, options: codeOptions, required: true },
    { key: 'name', title: 'Nama barang', width: 170, readOnly: true },
    { key: 'available', title: 'Tersedia', type: 'number', width: 90, readOnly: true },
    { key: 'qty', title: 'Qty kirim', type: 'number', width: 100, required: true, min: 1, precision: 0, summary: 'sum', validate: (v, row) => (row.available != null && v > row.available ? `Melebihi stok tersedia (${qty(row.available)})` : null) },
    { key: 'unit', title: 'Sat.', width: 70, readOnly: true },
    { key: 'note', title: 'Keterangan', width: 180 },
  ];

  const filled = lines.filter((l) => l.code);
  const totalQty = filled.reduce((s, l) => s + (Number(l.qty) || 0), 0);

  const changeHeader = (_, all) => {
    setHeader(all);
    if (all.source !== header.source) setLines((list) => list.map((l) => fillLine(l, all.source)));
  };
  const log = (color, text) => setHistory((h) => [...h, { color, children: `${text} · ${formatDate(NOW)}` }]);

  const next = async () => {
    if (stage === 0) {
      try {
        await form.validateFields();
      } catch {
        message.error('Periksa isian yang ditandai merah');
        return;
      }
      if (!filled.length || problems) {
        message.error(filled.length ? `${problems} isian barang perlu diperbaiki` : 'Tambahkan minimal satu barang');
        return;
      }
      setStage(1);
      log('blue', 'Disetujui Lina Marlina (kepala gudang tujuan)');
      message.success(`${NUMBER} disetujui, siap dikirim`);
    } else if (stage === 1) {
      setStage(2);
      log('orange', `Dikirim dengan ${header.vehicle}, sopir ${header.driver}`);
      message.success('Barang dalam perjalanan; stok gudang asal berkurang');
    } else if (stage === 2) {
      setStage(3);
      log('green', `Diterima lengkap di ${warehouseName(header.destination)}`);
      message.success('Barang diterima; stok gudang tujuan bertambah');
    }
  };
  const nextLabel = [
    { text: 'Ajukan transfer', icon: <SendIcon /> },
    { text: 'Kirim barang', icon: <TruckIcon /> },
    { text: 'Konfirmasi diterima', icon: <PackageCheckIcon /> },
  ][stage];

  const printLines = filled.map((l, i) => ({ key: l.key, no: i + 1, code: l.code, item: l.name ?? '-', qty: l.qty ?? 0, unit: l.unit ?? '', note: l.note ?? '' }));
  const printColumns = [
    { key: 'no', title: 'No', align: 'center', width: '6%' },
    { key: 'code', title: 'Kode', width: '16%' },
    { key: 'item', title: 'Barang' },
    { key: 'qty', title: 'Qty', align: 'right', width: '14%', render: (v, row) => `${qty(v)} ${row.unit}` },
    { key: 'note', title: 'Keterangan', width: '24%' },
  ];

  return (
    <ConfigProvider locale={idID}>
      <Shell
        app={WH_APP}
        menu={WH_MENU}
        user={WH_USER}
        notifications={WH_NOTIFICATIONS}
        active="wh-transfer"
        title="Transfer gudang"
        breadcrumb={[{ title: 'Gudang', href: '#' }, { title: 'Transfer gudang', href: '#' }, { title: NUMBER }]}
      >
        <Card className="mb-4">
          <div className="flex flex-wrap items-start gap-4">
            <div className="min-w-0 flex-1 basis-72">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold">
                  {warehouseName(header.source)}
                  <ArrowRightIcon className="size-4 text-ink/65 dark:text-ink-dark/65" aria-label="ke" />
                  {warehouseName(header.destination)}
                </h2>
                <Tag color={STAGES[stage].tag}>{STAGES[stage].label}</Tag>
              </div>
              <p className="mt-1 text-sm text-ink/65 dark:text-ink-dark/65">
                {NUMBER} · dibuat Dimas Wicaksono · {formatDate(NOW - DAY_MS)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button icon={<SaveIcon />} disabled={locked} onClick={() => message.success('Draf transfer disimpan')}>
                Simpan draf
              </Button>
              {nextLabel && (
                <Button type="primary" icon={nextLabel.icon} onClick={next}>
                  {nextLabel.text}
                </Button>
              )}
            </div>
          </div>
          <Steps className="mt-5" current={stage} status={stage === 3 ? 'finish' : 'process'} items={STAGES.map(({ title }) => ({ title }))} stepLabel={(n) => `Tahap ${n}`} responsive />
        </Card>

        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} xl={16}>
            <Card title="Informasi transfer" className="mb-4">
              <Form form={form} layout="vertical" requiredMark initialValues={header} onValuesChange={changeHeader} disabled={locked}>
                <Row gutter={16}>
                  <Col xs={24} md={12}>
                    <Form.Item name="source" label="Gudang asal" rules={[{ required: true, message: 'Pilih gudang asal' }]}>
                      <Select options={WAREHOUSE_OPTIONS} placeholder="Pilih gudang asal" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12}>
                    <Form.Item
                      name="destination"
                      label="Gudang tujuan"
                      rules={[
                        { required: true, message: 'Pilih gudang tujuan' },
                        { validator: (_, v) => (v && v === form.getFieldsValue().source ? Promise.reject(new Error('Gudang tujuan harus berbeda dari gudang asal')) : Promise.resolve()) },
                      ]}
                    >
                      <Select options={WAREHOUSE_OPTIONS} placeholder="Pilih gudang tujuan" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={8}>
                    <Form.Item name="shipDate" label="Tanggal kirim" rules={[{ required: true, message: 'Isi tanggal kirim' }]}>
                      <DatePicker min={TODAY} placeholder="Pilih tanggal" className="w-full" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={8}>
                    <Form.Item name="vehicle" label="No. kendaraan" rules={[{ required: true, message: 'Isi nomor kendaraan' }]}>
                      <Input placeholder="mis. B 1234 XYZ" maxLength={12} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={8}>
                    <Form.Item name="driver" label="Sopir" rules={[{ required: true, message: 'Isi nama sopir' }]}>
                      <Input placeholder="Nama sopir" />
                    </Form.Item>
                  </Col>
                  <Col span={24}>
                    <Form.Item name="note" label="Catatan" className="mb-0">
                      <Input.TextArea rows={2} maxLength={300} showCount placeholder="Tujuan transfer, instruksi bongkar muat" />
                    </Form.Item>
                  </Col>
                </Row>
              </Form>
            </Card>

            <Card title="Barang">
              <p className="mb-3 text-sm text-ink/65 dark:text-ink-dark/65">Pilih kode dari stok {warehouseName(header.source)}; nama dan stok tersedia terisi sendiri. Daftar kode juga bisa ditempel dari spreadsheet.</p>
              <EditableGrid
                columns={columns}
                value={lines}
                onChange={(rows, info) => {
                  setLines(rows.map((l) => fillLine(l, header.source)));
                  setProblems(info?.errors?.size ?? 0);
                }}
                readOnly={locked}
                allowAddRow={!locked}
                allowDeleteRow={!locked}
                height={260}
                size="small"
                aria-label={`Barang ${NUMBER}`}
              />
            </Card>
          </Col>

          <Col xs={24} xl={8}>
            <Card title="Ringkasan" className="mb-4">
              <Descriptions
                column={1}
                size="small"
                items={[
                  { label: 'Asal', children: warehouseName(header.source) },
                  { label: 'Tujuan', children: header.destination ? warehouseName(header.destination) : '-' },
                  { label: 'Tanggal kirim', children: header.shipDate ? formatDate(header.shipDate) : '-' },
                  { label: 'Jumlah barang', children: `${filled.length} baris · ${qty(totalQty)} unit` },
                  { label: 'Kendaraan', children: header.vehicle || '-' },
                ]}
              />
            </Card>
            <Card title="Riwayat">
              <Timeline items={history} pending={stage < 3 ? `Menunggu: ${STAGES[stage + 1].title.toLowerCase()}` : undefined} />
            </Card>
          </Col>
        </Row>

        {stage === 3 && <Alert type="success" showIcon className="mb-4" message="Transfer selesai" description={`Stok ${filled.length} barang sudah dipindahkan ke ${warehouseName(header.destination)}.`} />}

        <Card title="Pratinjau surat jalan">
          <div className="overflow-x-auto">
            <PrintLayout
              size="A5"
              orientation="landscape"
              margin="10mm"
              company={COMPANY}
              title="SURAT JALAN"
              number={NUMBER.replace('TRF', 'SJ')}
              meta={[
                { label: 'Tanggal', value: header.shipDate ? formatDate(header.shipDate) : '-' },
                { label: 'Ref. transfer', value: NUMBER },
                { label: 'Kendaraan', value: header.vehicle || '-' },
              ]}
              signatures={[
                { role: 'Pengirim', name: 'Dimas Wicaksono', title: warehouseName(header.source) },
                { role: 'Sopir', name: header.driver || '' },
                { role: 'Penerima', title: header.destination ? warehouseName(header.destination) : '' },
              ]}
              locale={PRINT_LOCALE}
            >
              <div className="mb-3 grid gap-1 sm:grid-cols-2">
                <div>
                  <span className="text-neutral-600">Dari: </span>
                  <span className="font-medium">{warehouseName(header.source)}</span>
                  <div className="text-neutral-600">{WAREHOUSES.find((w) => w.key === header.source)?.address}</div>
                </div>
                <div>
                  <span className="text-neutral-600">Tujuan: </span>
                  <span className="font-medium">{header.destination ? warehouseName(header.destination) : '-'}</span>
                  <div className="text-neutral-600">{WAREHOUSES.find((w) => w.key === header.destination)?.address}</div>
                </div>
              </div>
              <PrintLayout.Table columns={printColumns} data={printLines} summary={[{ label: 'Total qty', value: qty(totalQty) }]} />
              {header.note && <p className="mt-3 text-neutral-600">Catatan: {header.note}</p>}
            </PrintLayout>
          </div>
        </Card>
      </Shell>
    </ConfigProvider>
  );
}
