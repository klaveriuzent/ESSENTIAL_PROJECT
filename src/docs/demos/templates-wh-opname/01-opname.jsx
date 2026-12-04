/**
 * title: Stock opname
 * title.en: Stock count
 * description: Halaman stock opname siap salin: kepala dokumen dengan status dan tahapan (Steps), kotak ringkasan progres hitung dan nilai selisih, lalu lembar hitung di EditableGrid. Petugas mengetik qty fisik per barang, atau menempel satu kolom dari spreadsheet (Ctrl+V) dan mengisi ke bawah (Ctrl+D). Selisih dan nilainya dihitung otomatis dan diwarnai lewat cellStatus (hijau lebih, merah kurang); baris yang berselisih wajib diberi alasan lewat required berupa fungsi, jadi sel Alasan yang kosong bersudut merah. Daftar selisih di bawah menandai lebih dan kurang dengan warna, dan Ajukan approval aktif setelah semua barang dihitung tanpa masalah, lalu rantai persetujuan berjalan di ApprovalFlow.
 * description.en: A ready-to-copy stock count page: a document header with status and stages (Steps), summary tiles for counting progress and variance value, then the count sheet in an EditableGrid. Staff type the physical quantity per item, or paste a column from a spreadsheet (Ctrl+V) and fill down (Ctrl+D). The difference and its value are computed automatically and colored through cellStatus (green surplus, red shortage); every line with a difference needs a reason through a function in required, so an empty Reason cell gets a red corner. The variance list below colors surpluses and shortages, and Submit for approval turns on once every item is counted without problems, after which the approval chain runs in ApprovalFlow.
 * iframe: 1100
 */
import { useMemo, useState } from 'react';
import { Alert, ApprovalFlow, Button, Card, ClipboardCheckIcon, ClipboardListIcon, Col, ConfigProvider, CopyCheckIcon, EditableGrid, PrinterIcon, Progress, Row, SaveIcon, ScaleIcon, SendIcon, Statistic, Steps, Table, Tag, TrendingDownIcon, TrendingUpIcon, idID, message } from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { WH_APP, WH_MENU, WH_NOTIFICATIONS, WH_USER } from '../templates-wh-shared/_menu.jsx';
import { DAY_MS, ITEMS, NOW, formatDate, rupiah, signed } from '../templates-wh-shared/_data.js';

const DOC = { number: 'SO-2026-0012', warehouse: 'Gudang Pusat', area: 'Rak A dan B', counters: 'Bayu Saputra, Wulan Sari' };
const REASONS = ['Rusak', 'Hilang', 'Salah catat', 'Belum diposting', 'Salah lokasi', 'Lainnya'];

/** Physical count for a line: null until counted. Difference and its value follow from it. */
const withDiff = (row) => {
  const counted = typeof row.physical === 'number';
  const diff = counted ? row.physical - row.system : null;
  return { ...row, diff, value: counted ? diff * row.cost : null };
};

// the first ten lines are counted already: a few with a difference, one still without a reason
const DELTAS = [0, 0, -2, 0, 0, 3, 0, -5, 0, 0];
const FIRST_REASONS = { 2: 'Rusak', 7: 'Hilang' };
const FIRST_ROWS = ITEMS.filter((i) => i.rack === 'GP-A' || i.rack === 'GP-B')
  .slice(0, 14)
  .map((i, n) =>
    withDiff({
      key: i.code,
      code: i.code,
      name: i.name,
      bin: i.bin,
      unit: i.unit,
      system: i.onHand,
      cost: i.cost,
      physical: n < DELTAS.length ? i.onHand + DELTAS[n] : null,
      reason: FIRST_REASONS[n] ?? null,
      note: n === 7 ? 'Cek CCTV area B' : null,
    })
  );

/** Surplus green, shortage red; the sign in the text says the same for people who do not see the color. */
const diffStatus = (v) => (v > 0 ? 'success' : v < 0 ? 'error' : undefined);

const columns = [
  { key: 'code', title: 'Kode', width: 100, readOnly: true },
  { key: 'name', title: 'Nama barang', width: 160, readOnly: true },
  { key: 'bin', title: 'Bin', width: 90, readOnly: true },
  { key: 'unit', title: 'Sat.', width: 60, readOnly: true },
  { key: 'system', title: 'Qty sistem', type: 'number', width: 100, readOnly: true, summary: 'sum' },
  { key: 'physical', title: 'Qty fisik', type: 'number', width: 100, min: 0, precision: 0, summary: 'sum' },
  { key: 'diff', title: 'Selisih', type: 'number', width: 90, readOnly: true, format: signed, summary: 'sum', cellStatus: diffStatus },
  // required as a function: the empty Alasan cell itself is flagged while its line has a difference
  { key: 'reason', title: 'Alasan selisih', type: 'select', width: 150, options: REASONS, required: (row) => (row.diff ? 'Selisih ini perlu alasan' : false) },
  { key: 'value', title: 'Nilai selisih', type: 'currency', width: 140, readOnly: true, format: rupiah, summary: 'sum', cellStatus: diffStatus },
  { key: 'note', title: 'Catatan', width: 180 },
];

const STAGES = ['Persiapan', 'Hitung fisik', 'Review selisih', 'Approval', 'Posting'];

export default function Demo() {
  const [rows, setRows] = useState(FIRST_ROWS);
  const [problems, setProblems] = useState(0);
  const [submitted, setSubmitted] = useState(false);

  const counted = rows.filter((r) => typeof r.physical === 'number').length;
  const variances = useMemo(() => rows.filter((r) => r.diff), [rows]);
  const surplus = variances.filter((r) => r.diff > 0).reduce((s, r) => s + r.value, 0);
  const shortage = variances.filter((r) => r.diff < 0).reduce((s, r) => s + r.value, 0);
  const net = surplus + shortage;
  // reasons are checked here too, so the count is right before the first edit
  const issues = Math.max(problems, rows.filter((r) => r.diff && !r.reason).length);
  const ready = counted === rows.length && issues === 0;
  const stage = submitted ? 3 : counted === rows.length ? 2 : 1;

  const change = (next, info) => {
    setRows(next.map(withDiff));
    setProblems(info?.errors?.size ?? 0);
  };
  const fillBlanks = () => {
    const blanks = rows.filter((r) => typeof r.physical !== 'number').length;
    setRows((list) => list.map((r) => withDiff(typeof r.physical === 'number' ? r : { ...r, physical: r.system })));
    message.info(`${blanks} barang diisi sama dengan qty sistem`);
  };
  const submit = () => {
    setSubmitted(true);
    message.success(`${DOC.number} diajukan untuk approval`);
  };

  const varianceColumns = [
    { title: 'Kode', dataIndex: 'code', width: 100 },
    { title: 'Barang', dataIndex: 'name', width: 150 },
    {
      title: 'Selisih',
      dataIndex: 'diff',
      align: 'right',
      width: 110,
      render: (v, r) => (
        <span className={`inline-flex items-center gap-1 rounded px-1.5 font-semibold tabular-nums ${v > 0 ? 'bg-success/10 text-success-strong dark:text-success-light' : 'bg-danger/10 text-danger-strong dark:text-danger-light'}`}>
          {v > 0 ? <TrendingUpIcon className="size-3.5" aria-hidden="true" /> : <TrendingDownIcon className="size-3.5" aria-hidden="true" />}
          {signed(v)} {r.unit}
        </span>
      ),
    },
    { title: 'Nilai', dataIndex: 'value', align: 'right', width: 130, render: rupiah },
    { title: 'Alasan', dataIndex: 'reason', width: 140, render: (v) => (v ? <Tag>{v}</Tag> : <Tag color="error">Belum diisi</Tag>) },
  ];

  return (
    <ConfigProvider locale={idID}>
      <Shell
        app={WH_APP}
        menu={WH_MENU}
        user={WH_USER}
        notifications={WH_NOTIFICATIONS}
        active="wh-opname"
        title="Stock opname"
        breadcrumb={[{ title: 'Gudang', href: '#' }, { title: 'Stock opname', href: '#' }, { title: DOC.number }]}
      >
        <Card className="mb-4">
          <div className="flex flex-wrap items-start gap-4">
            <div className="min-w-0 flex-1 basis-72">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold">
                  {DOC.warehouse} · {DOC.area}
                </h2>
                <Tag color={submitted ? 'processing' : 'warning'}>{submitted ? 'Menunggu approval' : 'Sedang dihitung'}</Tag>
              </div>
              <p className="mt-1 text-sm text-ink/65 dark:text-ink-dark/65">
                {DOC.number} · cut-off stok {formatDate(NOW - DAY_MS)} 18.00 · penghitung {DOC.counters}
              </p>
            </div>
            <Button icon={<PrinterIcon />} onClick={() => message.info('Lembar hitung kosong dicetak')}>
              Cetak lembar hitung
            </Button>
          </div>
          <Steps className="mt-5" current={stage} items={STAGES.map((title) => ({ title }))} stepLabel={(n) => `Tahap ${n}`} responsive />
        </Card>

        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<ClipboardListIcon />} color="primary" title="Sudah dihitung" value={counted} suffix={`/ ${rows.length}`} />
              <Progress percent={Math.round((counted / rows.length) * 100)} size="small" className="mt-3" aria-label="Progres penghitungan" />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<ScaleIcon />} color="warning" title="Barang berselisih" value={variances.length} />
              <p className="mt-3 text-xs text-ink/65 dark:text-ink-dark/65">Akurasi {counted ? Math.round(((counted - variances.length) / counted) * 100) : 0}% dari yang sudah dihitung</p>
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<TrendingUpIcon />} color="success" title="Selisih lebih" value={rupiah(surplus)} />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<TrendingDownIcon />} color="danger" title="Selisih kurang" value={rupiah(shortage)} />
            </Card>
          </Col>
        </Row>

        <Card
          className="mb-4"
          title="Lembar hitung"
          extra={
            <Button size="small" icon={<CopyCheckIcon />} disabled={submitted || counted === rows.length} onClick={fillBlanks}>
              Isi yang kosong = qty sistem
            </Button>
          }
        >
          <p className="mb-3 text-sm text-ink/65 dark:text-ink-dark/65">Ketik qty fisik, atau salin satu kolom dari spreadsheet lalu klik sel Qty fisik pertama dan tekan Ctrl+V. Baris yang berselisih wajib diberi alasan; sel Alasan bersudut merah selama masih kosong.</p>
          <EditableGrid columns={columns} value={rows} onChange={change} allowAddRow={false} allowDeleteRow={false} readOnly={submitted} height={420} size="small" aria-label={`Lembar hitung ${DOC.number}`} />
        </Card>

        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} xl={15}>
            <Card title={`Selisih (${variances.length})`} className="h-full">
              <Table
                rowKey="key"
                dataSource={variances}
                columns={varianceColumns}
                pagination={false}
                scroll={{ x: 'max-content' }}
                size="small"
                locale={{ emptyText: 'Belum ada selisih' }}
                summary={() => (
                  <Table.Summary.Row>
                    <Table.Summary.Cell index={0} colSpan={3}>
                      <span className="font-semibold">Selisih bersih</span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={3} align="right">
                      <span className={`font-semibold tabular-nums ${net < 0 ? 'text-danger-strong dark:text-danger-light' : 'text-success-strong dark:text-success-light'}`}>{rupiah(net)}</span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={4} />
                  </Table.Summary.Row>
                )}
              />
            </Card>
          </Col>
          <Col xs={24} xl={9}>
            <Card title="Approval" className="h-full">
              <ApprovalFlow
                items={[
                  { title: 'Penghitung', approver: { name: 'Bayu Saputra', description: 'Staf gudang' }, status: submitted ? 'approved' : 'pending', time: submitted ? formatDate(NOW) : undefined },
                  { title: 'Kepala gudang', approver: { name: 'Dimas Wicaksono' }, status: submitted ? 'pending' : 'waiting' },
                  { title: 'Controller keuangan', approver: { name: 'Fitri Handayani', description: 'Menyetujui penyesuaian nilai' }, status: 'waiting' },
                ]}
              />
            </Card>
          </Col>
        </Row>

        {submitted && <Alert type="info" showIcon className="mb-4" message="Lembar hitung dikunci" description="Penyesuaian stok diposting otomatis setelah controller keuangan menyetujui." />}

        <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur dark:border-line-dark dark:bg-surface-dark/95">
          <span className="text-sm text-ink/65 dark:text-ink-dark/65">
            Selisih bersih <strong className={`ml-1 text-base tabular-nums ${net < 0 ? 'text-danger-strong dark:text-danger-light' : 'text-ink dark:text-ink-dark'}`}>{rupiah(net)}</strong>
          </span>
          {!submitted && !ready && (
            <span className="text-xs text-ink/65 dark:text-ink-dark/65">
              {counted < rows.length ? `${rows.length - counted} barang belum dihitung` : `${issues} isian perlu diperbaiki`}
            </span>
          )}
          <span className="ml-auto flex flex-wrap gap-2">
            <Button icon={<SaveIcon />} disabled={submitted} onClick={() => message.success('Draf lembar hitung disimpan')}>
              Simpan draf
            </Button>
            <Button type="primary" icon={submitted ? <ClipboardCheckIcon /> : <SendIcon />} disabled={submitted || !ready} onClick={submit}>
              {submitted ? 'Sudah diajukan' : 'Ajukan approval'}
            </Button>
          </span>
        </div>
      </Shell>
    </ConfigProvider>
  );
}
