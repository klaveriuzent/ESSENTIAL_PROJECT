/**
 * title: Laporan pembelian
 * title.en: Purchasing report
 * description: Halaman laporan siap salin: filter periode (kuartal, semester, tahun), departemen (pilihan ganda), dan dimensi pengelompokan (departemen, kategori, atau vendor). Di atasnya empat Statistic dengan tren dibanding periode sebelumnya, lalu grafik Column bertumpuk per bulan dan Pie porsi per dimensi. Table memakai groupBy dengan aggregate per kolom, jadi setiap kelompok bisa dibuka-tutup dan punya baris subtotal; baris total keseluruhan dibuat lewat summary. Ekspor Excel menulis file .xlsx lewat writeXlsx lengkap dengan subtotal dan total, dan Pratinjau cetak membuka PrintLayout A4 di Modal dengan kop, ringkasan, tabel, dan kotak tanda tangan. Bingkai aplikasi memakai templates-shared/_shell.jsx dengan menu dari templates-common-shared/_menu.jsx.
 * description.en: A ready-to-copy report page: filters for the period (quarter, half year, year), departments (multiple choice) and the grouping dimension (department, category or vendor). Above it four Statistics with a trend against the previous period, then a stacked Column chart per month and a Pie of the share per dimension. The Table uses groupBy with aggregate per column, so every group opens and closes and has a subtotal row; the grand total row comes from summary. Excel export writes an .xlsx file through writeXlsx with the subtotals and total, and Print preview opens an A4 PrintLayout in a Modal with the letterhead, summary, table and signature boxes. The app frame uses templates-shared/_shell.jsx with the menu from templates-common-shared/_menu.jsx.
 * iframe: 1000
 */
import { useMemo, useState } from 'react';
import {
  BoxesIcon,
  Button,
  Card,
  Col,
  Column,
  ConfigProvider,
  FileSpreadsheetIcon,
  Modal,
  Pie,
  PrintLayout,
  PrinterIcon,
  Radio,
  ReceiptIcon,
  Row,
  Select,
  Statistic,
  StoreIcon,
  Table,
  WalletIcon,
  downloadBytes,
  idID,
  message,
  writeXlsx,
} from '@/components';
import { CommonShell, COMMON_USER } from '../templates-common-shared/_menu.jsx';
import { COMPANY, DEPARTMENTS, MONTHS, NOW, PURCHASES, formatDate, qty, rupiah, shortRupiah } from '../templates-common-shared/_data.js';

const PERIODS = [
  { value: 'q4', label: 'Kuartal 4 2026', months: [9, 10, 11], prev: 'q3' },
  { value: 'q3', label: 'Kuartal 3 2026', months: [6, 7, 8], prev: 'q2' },
  { value: 'q2', label: 'Kuartal 2 2026', months: [3, 4, 5] },
  { value: 'h2', label: 'Semester 2 2026', months: [6, 7, 8, 9, 10, 11], prev: 'h1' },
  { value: 'h1', label: 'Semester 1 2026', months: [0, 1, 2, 3, 4, 5] },
  { value: 'y', label: 'Tahun 2026', months: MONTHS.map((_, i) => i) },
];
const periodOf = (v) => PERIODS.find((p) => p.value === v);
/** Grouping dimension and the breakdown shown inside each group. */
const DIMENSIONS = {
  department: { label: 'Departemen', sub: 'category', subLabel: 'Kategori' },
  category: { label: 'Kategori', sub: 'vendor', subLabel: 'Vendor' },
  vendor: { label: 'Vendor', sub: 'category', subLabel: 'Kategori' },
};
const sum = (list, f) => list.reduce((s, x) => s + f(x), 0);
const percent = (v) => `${(v * 100).toLocaleString('id-ID', { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`;
const change = (now, before) => (before ? Math.round(((now - before) / before) * 1000) / 10 : undefined);

/** Rows of one period and department choice. */
const pick = (period, depts) => (period ? PURCHASES.filter((p) => period.months.includes(p.month) && (!depts.length || depts.includes(p.department))) : []);

/** One row per group × breakdown with PO count, value and share, groups ordered by their total. */
function summarize(rows, dim) {
  const { sub } = DIMENSIONS[dim];
  const total = sum(rows, (r) => r.amount) || 1;
  const map = new Map();
  for (const r of rows) {
    const k = `${r[dim]}|${r[sub]}`;
    const cur = map.get(k) ?? { key: k, group: r[dim], name: r[sub], poCount: 0, amount: 0 };
    cur.poCount += r.poCount;
    cur.amount += r.amount;
    map.set(k, cur);
  }
  const list = [...map.values()].map((r) => ({ ...r, share: r.amount / total }));
  const groupTotal = (g) => sum(list.filter((r) => r.group === g), (r) => r.amount);
  return list.sort((a, b) => groupTotal(b.group) - groupTotal(a.group) || a.group.localeCompare(b.group) || b.amount - a.amount);
}

export default function Demo() {
  const [periodKey, setPeriodKey] = useState('q4');
  const [depts, setDepts] = useState([]);
  const [dim, setDim] = useState('department');
  const [printing, setPrinting] = useState(false);

  const period = periodOf(periodKey);
  const rows = useMemo(() => pick(period, depts), [period, depts]);
  const prevRows = useMemo(() => pick(periodOf(period.prev), depts), [period, depts]);
  const table = useMemo(() => summarize(rows, dim), [rows, dim]);
  const { label: dimLabel, subLabel } = DIMENSIONS[dim];

  const total = sum(rows, (r) => r.amount);
  const pos = sum(rows, (r) => r.poCount);
  const prevTotal = sum(prevRows, (r) => r.amount);
  const prevPos = sum(prevRows, (r) => r.poCount);
  const vendors = new Set(rows.map((r) => r.vendor)).size;
  const trendLabel = period.prev ? `vs ${periodOf(period.prev).label}` : undefined;
  const trend = (now, before, good = 'up') => (period.prev && before ? { value: change(now, before), suffix: '%', label: trendLabel, good } : undefined);

  const byMonth = period.months.flatMap((m) => {
    const inMonth = rows.filter((r) => r.month === m);
    return [...new Set(table.map((r) => r.group))].map((g) => ({ month: MONTHS[m], [dimLabel]: g, value: sum(inMonth.filter((r) => r[dim] === g), (r) => r.amount) }));
  });
  const byGroup = [...new Set(table.map((r) => r.group))].map((g) => ({ name: g, value: sum(table.filter((r) => r.group === g), (r) => r.amount) }));

  const columns = [
    { title: subLabel, dataIndex: 'name', width: 220 },
    { title: 'Jumlah PO', dataIndex: 'poCount', align: 'right', width: 110, render: qty, aggregate: 'sum', aggregateRender: (v) => <strong className="tabular-nums">{qty(v)}</strong> },
    {
      title: 'Nilai pembelian',
      dataIndex: 'amount',
      align: 'right',
      width: 170,
      render: (v) => <span className="tabular-nums">{rupiah(v)}</span>,
      aggregate: 'sum',
      aggregateRender: (v) => <strong className="tabular-nums">{rupiah(v)}</strong>,
    },
    {
      title: 'Rata-rata per PO',
      key: 'avg',
      align: 'right',
      width: 160,
      render: (_, r) => <span className="tabular-nums">{rupiah(r.amount / r.poCount)}</span>,
      aggregate: (list) => sum(list, (r) => r.amount) / sum(list, (r) => r.poCount),
      aggregateRender: (v) => <strong className="tabular-nums">{rupiah(v)}</strong>,
    },
    { title: 'Porsi', dataIndex: 'share', align: 'right', width: 90, render: percent, aggregate: 'sum', aggregateRender: (v) => <strong className="tabular-nums">{percent(v)}</strong> },
  ];

  // grouped rows for the Excel file and the printout: group, its lines, then its subtotal
  const groups = [...new Set(table.map((r) => r.group))].map((g) => {
    const lines = table.filter((r) => r.group === g);
    return { name: g, lines, poCount: sum(lines, (r) => r.poCount), amount: sum(lines, (r) => r.amount), share: sum(lines, (r) => r.share) };
  });

  const exportExcel = async () => {
    const sheetRows = [
      [`Laporan pembelian per ${dimLabel.toLowerCase()} — ${period.label}`],
      [`Departemen: ${depts.length ? depts.join(', ') : 'semua'} · dibuat ${formatDate(NOW)}`],
      [],
      [dimLabel, subLabel, 'Jumlah PO', 'Nilai pembelian (Rp)', 'Porsi'],
      ...groups.flatMap((g) => [...g.lines.map((r) => [g.name, r.name, r.poCount, r.amount, r.share]), [`Subtotal ${g.name}`, '', g.poCount, g.amount, g.share]]),
      ['Total', '', pos, total, 1],
    ];
    downloadBytes(await writeXlsx([{ name: 'Laporan', rows: sheetRows, header: true, columns: [{ width: 28 }, { width: 28 }, { width: 12, numFmt: '#,##0' }, { width: 22, numFmt: '#,##0' }, { width: 10, numFmt: '0.0%' }] }]), `laporan-pembelian-${periodKey}.xlsx`);
    message.success('File Excel diunduh');
  };

  const printData = groups.flatMap((g) => [
    { key: `${g.name}-h`, kind: 'group', name: g.name },
    ...g.lines.map((r) => ({ ...r, kind: 'line' })),
    { key: `${g.name}-s`, kind: 'subtotal', name: `Subtotal ${g.name}`, poCount: g.poCount, amount: g.amount, share: g.share },
  ]);
  const strong = (r, text) => (r.kind === 'line' ? text : <strong>{text}</strong>);

  return (
    <ConfigProvider locale={idID}>
      <CommonShell active="report" title="Laporan pembelian" breadcrumb={[{ title: 'Laporan', href: '#' }, { title: 'Pembelian' }]}>
        <Card className="mb-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="grid w-full gap-1 text-sm sm:w-48">
              <span className="text-xs font-medium text-ink/75 dark:text-ink-dark/75">Periode</span>
              <Select value={periodKey} onChange={setPeriodKey} options={PERIODS.map((p) => ({ label: p.label, value: p.value }))} aria-label="Periode" />
            </div>
            <div className="grid w-full gap-1 text-sm sm:w-72">
              <span className="text-xs font-medium text-ink/75 dark:text-ink-dark/75">Departemen</span>
              <Select mode="multiple" value={depts} onChange={setDepts} allowClear placeholder="Semua departemen" options={DEPARTMENTS.map((d) => ({ label: d, value: d }))} aria-label="Departemen" />
            </div>
            <div className="grid gap-1 text-sm">
              <span id="report-dim" className="text-xs font-medium text-ink/75 dark:text-ink-dark/75">
                Kelompokkan per
              </span>
              <Radio.Group
                optionType="button"
                value={dim}
                onChange={(e) => setDim(e.target.value)}
                aria-labelledby="report-dim"
                options={Object.entries(DIMENSIONS).map(([value, d]) => ({ label: d.label, value }))}
              />
            </div>
            <span className="flex w-full flex-wrap gap-2 lg:ml-auto lg:w-auto">
              <Button icon={<FileSpreadsheetIcon />} onClick={exportExcel} disabled={!rows.length}>
                Ekspor Excel
              </Button>
              <Button icon={<PrinterIcon />} onClick={() => setPrinting(true)} disabled={!rows.length}>
                Pratinjau cetak
              </Button>
            </span>
          </div>
        </Card>

        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<WalletIcon />} color="primary" title="Total pembelian" value={total} formatter={shortRupiah} trend={trend(total, prevTotal, 'down')} />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<ReceiptIcon />} color="info" title="Jumlah PO" value={pos} formatter={qty} trend={trend(pos, prevPos)} />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<BoxesIcon />} color="warning" title="Rata-rata per PO" value={pos ? total / pos : 0} formatter={shortRupiah} trend={trend(pos ? total / pos : 0, prevPos ? prevTotal / prevPos : 0, 'down')} />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<StoreIcon />} color="success" title="Vendor dipakai" value={vendors} />
            </Card>
          </Col>
        </Row>

        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} xl={16}>
            <Card title={`Pembelian per bulan dan ${dimLabel.toLowerCase()}`} className="h-full">
              <Column data={byMonth} xField="month" yField="value" colorField={dimLabel} stack height={280} meta={{ value: { alias: 'Nilai', formatter: shortRupiah } }} aria-label={`Nilai pembelian per bulan, ditumpuk per ${dimLabel.toLowerCase()}`} />
            </Card>
          </Col>
          <Col xs={24} xl={8}>
            <Card title={`Porsi per ${dimLabel.toLowerCase()}`} className="h-full">
              <Pie data={byGroup} angleField="value" colorField="name" innerRadius={0.6} height={280} legend={{ position: 'bottom' }} meta={{ value: { alias: 'Nilai', formatter: shortRupiah } }} aria-label={`Porsi nilai pembelian per ${dimLabel.toLowerCase()}`} />
            </Card>
          </Col>
        </Row>

        <Card title={`Rincian per ${dimLabel.toLowerCase()} dan ${subLabel.toLowerCase()}`}>
          <Table
            rowKey="key"
            dataSource={table}
            columns={columns}
            groupBy="group"
            groupRender={(key) => key}
            pagination={false}
            scroll={{ x: 'max-content' }}
            size="middle"
            aria-label="Rincian laporan pembelian"
            locale={{ emptyText: 'Tidak ada pembelian di periode ini' }}
            summary={() => (
              <Table.Summary>
                <Table.Summary.Row>
                  <Table.Summary.Cell>
                    <strong>Total keseluruhan</strong>
                  </Table.Summary.Cell>
                  <Table.Summary.Cell align="right">
                    <strong className="tabular-nums">{qty(pos)}</strong>
                  </Table.Summary.Cell>
                  <Table.Summary.Cell align="right">
                    <strong className="tabular-nums">{rupiah(total)}</strong>
                  </Table.Summary.Cell>
                  <Table.Summary.Cell align="right">
                    <strong className="tabular-nums">{rupiah(pos ? total / pos : 0)}</strong>
                  </Table.Summary.Cell>
                  <Table.Summary.Cell align="right">
                    <strong className="tabular-nums">{rows.length ? '100,0%' : '-'}</strong>
                  </Table.Summary.Cell>
                </Table.Summary.Row>
              </Table.Summary>
            )}
          />
        </Card>

        <Modal open={printing} title="Pratinjau cetak" width={900} footer={null} onCancel={() => setPrinting(false)}>
          <div className="overflow-x-auto">
            <PrintLayout
              company={COMPANY}
              title="LAPORAN PEMBELIAN"
              number={`LAP-2026-${periodKey.toUpperCase()}`}
              meta={[
                { label: 'Periode', value: period.label },
                { label: 'Per', value: dimLabel },
                { label: 'Departemen', value: depts.length ? depts.join(', ') : 'Semua' },
                { label: 'Dicetak', value: formatDate(NOW) },
              ]}
              footerNote={`Laporan pembelian · ${period.label}`}
              signatures={[
                { role: 'Disusun oleh', name: COMMON_USER.name, title: 'Administrator Sistem' },
                { role: 'Diketahui', name: 'Arief Kurniawan', title: 'Manajer Pembelian' },
              ]}
              footer="Laporan ini dibuat dari sistem; angka dalam Rupiah sebelum pajak."
            >
              <div className="mb-4 grid grid-cols-3 gap-2 text-[11px]">
                {[
                  ['Total pembelian', rupiah(total)],
                  ['Jumlah PO', qty(pos)],
                  ['Vendor dipakai', qty(vendors)],
                ].map(([label, value]) => (
                  <div key={label} className="rounded border border-neutral-300 px-2 py-1.5">
                    <div className="text-neutral-600">{label}</div>
                    <div className="text-sm font-semibold">{value}</div>
                  </div>
                ))}
              </div>
              <PrintLayout.Table
                columns={[
                  { key: 'name', title: `${dimLabel} / ${subLabel}`, render: (v, r) => (r.kind === 'line' ? <span className="pl-3">{v}</span> : <strong>{v}</strong>) },
                  { key: 'poCount', title: 'PO', align: 'right', width: '10%', render: (v, r) => (r.kind === 'group' ? '' : strong(r, qty(v))) },
                  { key: 'share', title: 'Porsi', align: 'right', width: '12%', render: (v, r) => (r.kind === 'group' ? '' : strong(r, percent(v))) },
                  { key: 'amount', title: 'Nilai (Rp)', align: 'right', width: '24%', render: (v, r) => (r.kind === 'group' ? '' : strong(r, rupiah(v))) },
                ]}
                data={printData}
                summary={[{ label: 'Total keseluruhan', value: rupiah(total), strong: true }]}
              />
            </PrintLayout>
          </div>
        </Modal>
      </CommonShell>
    </ConfigProvider>
  );
}
