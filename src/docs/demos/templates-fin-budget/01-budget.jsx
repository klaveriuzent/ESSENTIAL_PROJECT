/**
 * title: Dashboard anggaran
 * title.en: Budget dashboard
 * description: Halaman dashboard keuangan siap salin: filter lokasi yang menghitung ulang semua angka, empat kotak KPI (budget, realisasi, komitmen PO, sisa), budget vs realisasi per departemen (Column), kategori biaya terbesar (Bar), tren realisasi bulanan dengan serapan kumulatif (DualAxes), jalan dari budget ke sisa anggaran (Waterfall), tabel pemakaian per departemen dengan BudgetMeter kecil, dan persetujuan yang menunggu diurutkan dari nilai terbesar dengan sisa SLA.
 * description.en: A ready-to-copy finance dashboard: a location filter that recomputes every number, four KPI tiles (budget, actual, PO commitments, remaining), budget vs actual per department (Column), the largest cost categories (Bar), the monthly actual trend with cumulative absorption (DualAxes), the walk from budget to what is left (Waterfall), a per-department usage table with small BudgetMeters, and waiting approvals sorted by value with the SLA left.
 * iframe: 1100
 */
import { useState } from 'react';
import { Download, Landmark, PiggyBank, ReceiptText, Wallet } from 'lucide-react';
import { Bar, BudgetMeter, Button, Card, Col, Column, ConfigProvider, DualAxes, Pie, Progress, Row, Select, SlaBadge, Statistic, Table, Tag, Waterfall, message } from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { SLA_ID, rupiah, shortRupiah } from '../templates-shared/_data.js';
import { FIN_APP, FIN_MENU, FIN_NOTIFICATIONS, FIN_USER } from '../templates-fin-shared/_menu.jsx';
import { DEPT_BUDGETS, FIN_MONTHS, LOCATION_SHARE, MONTHLY_ACTUAL, PENDING_APPROVALS, SPEND_CATEGORIES } from '../templates-fin-shared/_data.js';

const juta = (v) => `${Math.round(v).toLocaleString('id-ID')} jt`;
const METER_ID = { actual: 'Terpakai', committed: 'Komitmen PO', request: 'Diajukan', remaining: 'Sisa', over: 'Lewat budget', overBy: (a) => `Lewat ${a}`, nearLimit: 'Hampir habis', total: 'Semua departemen' };
const TYPE_COLORS = { 'Purchase Request': 'processing', Invoice: 'warning', Reimbursement: 'success', 'Pindah anggaran': 'default' };

export default function Demo() {
  const [location, setLocation] = useState('Semua');
  const k = LOCATION_SHARE[location];

  // every amount follows the location share
  const depts = DEPT_BUDGETS.map((d) => ({ ...d, budget: d.budget * k, actual: d.actual * k, committed: d.committed * k, request: d.request * k }));
  const total = depts.reduce((s, d) => ({ budget: s.budget + d.budget, actual: s.actual + d.actual, committed: s.committed + d.committed }), { budget: 0, actual: 0, committed: 0 });
  const remaining = total.budget - total.actual - total.committed;
  const used = (total.actual / total.budget) * 100;
  const monthly = MONTHLY_ACTUAL.map((v) => v * k);
  const budgetJt = total.budget / 1e6;
  let running = 0;
  const trend = FIN_MONTHS.map((bulan, i) => {
    running += monthly[i];
    return { bulan, realisasi: Math.round(monthly[i]), serapan: Math.round((running / budgetJt) * 1000) / 10 };
  });
  const byDept = depts.flatMap((d) => [
    { department: d.department, type: 'Budget', value: d.budget },
    { department: d.department, type: 'Realisasi', value: d.actual },
  ]);
  const categories = SPEND_CATEGORIES.map((c) => ({ ...c, value: c.value * k }));
  const cat = (name) => categories.find((c) => c.category === name).value;
  const walk = [
    { pos: 'Budget awal', nilai: (budgetJt * 13.6) / 14.2, type: 'total' },
    { pos: 'Revisi tengah tahun', nilai: (budgetJt * 0.6) / 14.2 },
    { pos: 'Budget berjalan', type: 'subtotal' },
    { pos: 'Pemasaran', nilai: -cat('Pemasaran & promosi') },
    { pos: 'Sewa & utilitas', nilai: -cat('Sewa & utilitas') },
    { pos: 'Perjalanan & transport', nilai: -(cat('Perjalanan dinas') + cat('Transport & logistik')) },
    { pos: 'Jasa & lisensi', nilai: -(cat('Jasa profesional') + cat('Lisensi perangkat lunak')) },
    { pos: 'Lainnya', nilai: -(cat('ATK & perlengkapan') + cat('Lain-lain')) },
    { pos: 'Komitmen PO', nilai: -total.committed / 1e6 },
    { pos: 'Sisa', type: 'total' },
  ];
  const pending = PENDING_APPROVALS.map((p) => ({ ...p, amount: p.amount * k })).sort((a, b) => b.amount - a.amount);
  const pendingByType = Object.entries(pending.reduce((acc, p) => ({ ...acc, [p.type]: (acc[p.type] ?? 0) + p.amount }), {})).map(([type, value]) => ({ type, value }));

  const tiles = [
    { key: 'budget', icon: <Landmark />, color: 'primary', title: 'Budget 2026', value: total.budget, note: 'Termasuk revisi tengah tahun' },
    { key: 'actual', icon: <ReceiptText />, color: 'info', title: 'Realisasi', value: total.actual, trend: { value: 6.2, label: 'Nov vs Okt', good: 'down' } },
    { key: 'committed', icon: <Wallet />, color: 'warning', title: 'Komitmen PO', value: total.committed, note: 'PO terbit, belum ditagih' },
    { key: 'remaining', icon: <PiggyBank />, color: 'success', title: 'Sisa anggaran', value: remaining, note: `${((remaining / total.budget) * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}% dari budget` },
  ];

  return (
    <Shell app={FIN_APP} menu={FIN_MENU} user={FIN_USER} notifications={FIN_NOTIFICATIONS} active="budget" title="Anggaran 2026" breadcrumb={[{ title: 'Anggaran' }]}>
      <ConfigProvider locale={{ global: { lang: 'id-ID', numberLocale: 'id-ID' } }}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Select value={location} onChange={setLocation} options={Object.keys(LOCATION_SHARE).map((l) => ({ label: l === 'Semua' ? 'Semua lokasi' : l, value: l }))} className="w-48" aria-label="Lokasi" />
          <span className="text-sm text-ink/65 dark:text-ink-dark/65">Realisasi sampai 4 Des 2026</span>
          <Button className="ml-auto" icon={<Download />} onClick={() => message.success('Laporan anggaran diunduh')}>
            Unduh laporan
          </Button>
        </div>

        <Row gutter={[16, 16]}>
          {tiles.map((t) => (
            <Col key={t.key} xs={24} sm={12} xl={6}>
              <Card className="h-full">
                <Statistic variant="tile" icon={t.icon} color={t.color} title={t.title} value={t.value} formatter={shortRupiah} trend={t.trend} />
                {t.key === 'actual' ? (
                  <Progress percent={Math.round(used * 10) / 10} size="small" className="mt-3" aria-label={`Realisasi ${used.toFixed(1)}% dari budget`} />
                ) : (
                  <p className="mt-3 text-xs text-ink/65 dark:text-ink-dark/65">{t.note}</p>
                )}
              </Card>
            </Col>
          ))}

          <Col xs={24} xl={14}>
            <Card title="Budget vs realisasi per departemen" className="h-full">
              <div className="relative overflow-hidden">
                <Column data={byDept} xField="department" yField="value" colorField="type" height={280} meta={{ value: { alias: 'Nilai', formatter: shortRupiah }, department: { alias: 'Departemen' } }} aria-label="Budget dan realisasi per departemen" />
              </div>
            </Card>
          </Col>
          <Col xs={24} xl={10}>
            <Card title="Kategori biaya terbesar" className="h-full">
              <div className="relative overflow-hidden">
                <Bar data={categories} xField="value" yField="category" meta={{ value: { alias: 'Realisasi', formatter: juta }, category: { alias: 'Kategori' } }} aria-label="Realisasi per kategori biaya" />
              </div>
            </Card>
          </Col>

          <Col xs={24} xl={12}>
            <Card title="Tren realisasi bulanan" className="h-full">
              <div className="relative overflow-hidden">
                <DualAxes
                  data={trend}
                  xField="bulan"
                  yField={['realisasi', 'serapan']}
                  height={280}
                  meta={{ realisasi: { alias: 'Realisasi (Rp jt)', formatter: juta }, serapan: { alias: 'Serapan kumulatif (%)', formatter: (v) => `${v.toLocaleString('id-ID')}%` }, bulan: { alias: 'Bulan' } }}
                  aria-label="Realisasi per bulan dan serapan kumulatif budget 2026"
                />
              </div>
            </Card>
          </Col>
          <Col xs={24} xl={12}>
            <Card title="Dari budget ke sisa anggaran" className="h-full">
              <div className="relative overflow-hidden">
                <Waterfall
                  data={walk}
                  xField="pos"
                  yField="nilai"
                  height={280}
                  meta={{ pos: { alias: 'Pos' }, nilai: { alias: 'Nilai', formatter: juta } }}
                  locale={{ increase: 'Naik', decrease: 'Turun', total: 'Total', runningTotal: 'Jumlah berjalan' }}
                  aria-label="Budget awal, revisi, realisasi per kelompok biaya, komitmen, dan sisa anggaran"
                />
              </div>
            </Card>
          </Col>

          <Col span={24}>
            <Card title="Pemakaian per departemen">
              <Table
                size="small"
                rowKey="key"
                pagination={false}
                dataSource={depts}
                scroll={{ x: 'max-content' }}
                columns={[
                  {
                    title: 'Departemen',
                    dataIndex: 'department',
                    render: (v, r) => (
                      <span className="block">
                        <span className="block font-medium">{v}</span>
                        <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{r.cc}</span>
                      </span>
                    ),
                  },
                  { title: 'Budget', dataIndex: 'budget', align: 'right', render: shortRupiah, sorter: (a, b) => a.budget - b.budget },
                  { title: 'Realisasi', dataIndex: 'actual', align: 'right', render: shortRupiah, sorter: (a, b) => a.actual - b.actual },
                  {
                    title: 'Pemakaian',
                    key: 'meter',
                    width: 280,
                    render: (_, r) => <BudgetMeter size="small" budget={r.budget} actual={r.actual} committed={r.committed} request={r.request} formatter={shortRupiah} locale={METER_ID} />,
                  },
                  {
                    title: 'Sisa',
                    key: 'left',
                    align: 'right',
                    render: (_, r) => {
                      const left = r.budget - r.actual - r.committed;
                      return <span className={left < 0 ? 'font-medium text-danger-strong dark:text-danger-light tabular-nums' : 'tabular-nums'}>{left < 0 ? `- ${shortRupiah(-left)}` : shortRupiah(left)}</span>;
                    },
                  },
                ]}
              />
            </Card>
          </Col>

          <Col xs={24} xl={8}>
            <Card title="Menunggu persetujuan" className="h-full">
              <div className="relative overflow-hidden">
                <Pie data={pendingByType} angleField="value" colorField="type" innerRadius={0.6} height={260} legend={{ position: 'bottom' }} meta={{ value: { alias: 'Nilai', formatter: shortRupiah } }} aria-label="Nilai yang menunggu persetujuan per jenis dokumen" />
              </div>
            </Card>
          </Col>
          <Col xs={24} xl={16}>
            <Card title="Persetujuan terbesar" extra={<a href="#" className="text-sm text-primary hover:underline dark:text-primary-light">Lihat semua</a>} className="h-full">
              <Table
                size="small"
                rowKey="key"
                pagination={false}
                dataSource={pending}
                scroll={{ x: 'max-content' }}
                columns={[
                  {
                    title: 'Dokumen',
                    dataIndex: 'number',
                    render: (v, r) => (
                      <span className="block">
                        <a href="#" className="font-medium text-primary hover:underline dark:text-primary-light">
                          {v}
                        </a>
                        <span className="block max-w-64 truncate text-xs text-ink/65 dark:text-ink-dark/65">{r.title}</span>
                      </span>
                    ),
                  },
                  { title: 'Jenis', dataIndex: 'type', render: (t) => <Tag color={TYPE_COLORS[t]}>{t}</Tag> },
                  { title: 'Departemen', dataIndex: 'department' },
                  { title: 'Nilai', dataIndex: 'amount', align: 'right', render: (v) => <span className="tabular-nums">{rupiah(v)}</span> },
                  { title: 'Sisa SLA', key: 'sla', render: (_, r) => <SlaBadge variant="text" start={r.submitted} deadline={r.deadline} locale={SLA_ID} /> },
                ]}
              />
            </Card>
          </Col>
        </Row>
      </ConfigProvider>
    </Shell>
  );
}
