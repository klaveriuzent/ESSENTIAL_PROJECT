/**
 * title: Dashboard penjualan
 * title.en: Sales dashboard
 * description: Dashboard penjualan siap salin: empat kotak KPI dengan tren dan grafik mini, pencapaian target tahun ini dan bulan berjalan (Gauge dengan penanda target sesuai jalur), omzet dan jumlah pesanan per bulan (DualAxes), konversi tahap penjualan dibanding periode lalu (Funnel), peringkat tenaga penjualan dengan progres terhadap target, dan tabel pelanggan teratas. Grid menyusun ulang kotak di layar sempit.
 * description.en: A ready-to-copy sales dashboard: four KPI tiles with trends and small charts, target achievement for the year and the current month (Gauge with an on-pace target marker), revenue and order count per month (DualAxes), stage conversion against the previous period (Funnel), a sales leaderboard with progress against target, and a top customers table. The grid restacks the tiles on narrow screens.
 * iframe: 1180
 */
import { Handshake, Receipt, Target, Wallet } from 'lucide-react';
import { Avatar, Card, Col, DualAxes, Funnel, Gauge, Progress, Row, Statistic, Table, Tag, Tiny, initialsOf } from '@/components';
import { SalesShell } from '../templates-sales-shared/_menu.jsx';
import { FUNNEL, LEADERBOARD, REVENUE_BY_MONTH, TOP_CUSTOMERS, WEEKLY_DEALS, WEEKLY_REVENUE, YEAR_REVENUE, YEAR_TARGET } from '../templates-sales-shared/_data.js';
import { formatDate, NOW, rupiah, shortRupiah } from '../templates-shared/_data.js';

const pct = (v) => `${v}%`;
const RANGES = [
  { to: 70, color: 'danger', label: 'Tertinggal' },
  { to: 90, color: 'warning', label: 'Perlu dikejar' },
  { to: 100, color: 'success', label: 'Sesuai jalur' },
];
// expected share of the target by today: Jan–Nov in full plus 4 of 31 days of December
const YEAR_PACE = Math.round(((YEAR_TARGET - 3.0e9 + (3.0e9 * 4) / 31) / YEAR_TARGET) * 100);
const MONTH_PACE = Math.round((4 / 31) * 100);
// December so far: on pace from the daily share of the month target
const MONTH_RANGES = [
  { to: Math.round(MONTH_PACE * 0.7), color: 'danger', label: 'Tertinggal' },
  { to: MONTH_PACE, color: 'warning', label: 'Perlu dikejar' },
  { to: 100, color: 'success', label: 'Sesuai jalur' },
];
const DEC = { revenue: 0.41e9, target: 3.0e9 };

export default function Demo() {
  return (
    <SalesShell active="dashboard" title="Dashboard penjualan" breadcrumb={[{ title: 'Penjualan', href: '#' }, { title: 'Dashboard' }]}>
      <p className="mb-4 text-sm text-ink/65 dark:text-ink-dark/65">Data sampai {formatDate(NOW)} · semua cabang</p>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic variant="tile" icon={<Wallet />} color="primary" title="Omzet tahun ini" value={(YEAR_REVENUE / 1e9).toFixed(1).replace('.', ',')} prefix="Rp" suffix="M" trend={{ value: 14, label: 'vs 2025' }} />
            <Tiny.Area data={WEEKLY_REVENUE} height={32} className="mt-3" aria-label="Omzet per minggu, 12 minggu terakhir" />
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic variant="tile" icon={<Handshake />} color="success" title="Deal menang Nov" value={71} trend={{ value: 22, label: 'vs Oktober' }} />
            <Tiny.Column data={WEEKLY_DEALS} height={32} className="mt-3" aria-label="Deal menang per minggu, 12 minggu terakhir" />
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic variant="tile" icon={<Target />} color="warning" title="Win rate" value={41} suffix="%" trend={{ value: 2.5, label: 'vs kuartal lalu' }} />
            <Progress percent={41} showInfo={false} size="small" className="mt-4" aria-label="Win rate 41%" />
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic variant="tile" icon={<Receipt />} color="info" title="Rata-rata nilai deal" value={41.8} precision={1} prefix="Rp" suffix="jt" trend={{ value: 3, good: 'up', label: 'vs bulan lalu' }} />
            <p className="mt-4 text-xs text-ink/65 dark:text-ink-dark/65">Siklus rata-rata 34 hari dari prospek ke menang</p>
          </Card>
        </Col>

        <Col xs={24} xl={9}>
          <Card title="Pencapaian target" className="h-full">
            <div className="grid grid-cols-2 gap-2">
              <div className="text-center">
                <Gauge value={Math.round((YEAR_REVENUE / YEAR_TARGET) * 100)} ranges={RANGES} target={YEAR_PACE} formatter={pct} title="tahun 2026" size="small" aria-label="Pencapaian target tahun 2026" />
                <p className="mt-1 text-xs text-ink/65 tabular-nums dark:text-ink-dark/65">
                  {shortRupiah(YEAR_REVENUE)} dari {shortRupiah(YEAR_TARGET)}
                </p>
              </div>
              <div className="text-center">
                <Gauge value={Math.round((DEC.revenue / DEC.target) * 100)} ranges={MONTH_RANGES} target={MONTH_PACE} formatter={pct} title="Desember" size="small" aria-label="Pencapaian target Desember" />
                <p className="mt-1 text-xs text-ink/65 tabular-nums dark:text-ink-dark/65">
                  {shortRupiah(DEC.revenue)} dari {shortRupiah(DEC.target)}
                </p>
              </div>
            </div>
            <p className="mt-4 text-xs text-ink/65 dark:text-ink-dark/65">Penanda di busur: posisi yang seharusnya dicapai per hari ini.</p>
            <dl className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 border-t border-line pt-4 text-sm dark:border-line-dark">
              <dt className="text-ink/65 dark:text-ink-dark/65">Sisa target 2026</dt>
              <dd className="text-right font-medium tabular-nums">{shortRupiah(YEAR_TARGET - YEAR_REVENUE)}</dd>
              <dt className="text-ink/65 dark:text-ink-dark/65">Perlu per hari kerja (19 hari)</dt>
              <dd className="text-right font-medium tabular-nums">{shortRupiah((YEAR_TARGET - YEAR_REVENUE) / 19)}</dd>
              <dt className="text-ink/65 dark:text-ink-dark/65">Pipeline closing Desember</dt>
              <dd className="text-right font-medium tabular-nums">{shortRupiah(1.18e9)}</dd>
            </dl>
          </Card>
        </Col>
        <Col xs={24} xl={15}>
          <Card title="Omzet dan pesanan per bulan" extra={<span className="text-xs text-ink/65 dark:text-ink-dark/65">Jan–Nov 2026</span>} className="h-full">
            <DualAxes
              data={REVENUE_BY_MONTH.slice(0, 11)}
              xField="bulan"
              yField={['omzet', 'pesanan']}
              height={300}
              meta={{ bulan: { alias: 'Bulan' }, omzet: { alias: 'Omzet', formatter: shortRupiah }, pesanan: { alias: 'Pesanan' } }}
              aria-label="Omzet dan jumlah pesanan per bulan 2026"
            />
          </Card>
        </Col>

        <Col xs={24} xl={10}>
          <Card title="Konversi tahap" extra={<span className="text-xs text-ink/65 dark:text-ink-dark/65">garis putus: kuartal lalu</span>} className="h-full">
            {/* clip keeps the chart's hidden data table from widening the page on phones */}
            <div className="relative overflow-x-clip">
              <Funnel data={FUNNEL} xField="tahap" yField="jumlah" compareField="lalu" height={300} meta={{ tahap: { alias: 'Tahap' }, jumlah: { alias: 'Deal' }, lalu: { alias: 'Kuartal lalu' } }} aria-label="Konversi tahap penjualan kuartal ini" />
            </div>
          </Card>
        </Col>
        <Col xs={24} xl={14}>
          <Card title="Peringkat tenaga penjualan" extra={<span className="text-xs text-ink/65 dark:text-ink-dark/65">omzet tahun ini</span>} className="h-full">
            <ol className="grid gap-4">
              {LEADERBOARD.map((p, i) => {
                const reach = Math.round((p.revenue / p.target) * 100);
                return (
                  <li key={p.name} className="flex items-center gap-3">
                    <span
                      className={
                        i === 0
                          ? 'relative grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary-strong tabular-nums dark:bg-primary/20 dark:text-primary-light'
                          : 'relative grid size-7 shrink-0 place-items-center rounded-full bg-black/5 text-sm font-semibold text-ink/75 tabular-nums dark:bg-white/10 dark:text-ink-dark/75'
                      }
                    >
                      <span className="sr-only">Peringkat </span>
                      {i + 1}
                    </span>
                    <Avatar size="small" variant="gradient" seed={p.name}>
                      {initialsOf(p.name)}
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <span className="truncate font-medium">{p.name}</span>
                        <span className="text-xs text-ink/65 dark:text-ink-dark/65">
                          {p.branch} · {p.won} deal
                        </span>
                        <span className="ml-auto text-sm font-semibold tabular-nums">{shortRupiah(p.revenue)}</span>
                      </div>
                      <Progress percent={Math.min(reach, 100)} format={() => `${reach}%`} size="small" status={reach >= 100 ? 'success' : reach < 80 ? 'exception' : 'normal'} aria-label={`${p.name} mencapai ${reach}% target`} />
                    </div>
                  </li>
                );
              })}
            </ol>
          </Card>
        </Col>

        <Col span={24}>
          <Card title="Pelanggan teratas" extra={<a href="#" className="text-sm text-primary hover:underline dark:text-primary-light">Lihat semua</a>}>
            <Table
              size="small"
              pagination={false}
              rowKey="key"
              dataSource={TOP_CUSTOMERS}
              scroll={{ x: 'max-content' }}
              columns={[
                { title: '#', key: 'rank', width: 48, render: (_, r, i) => <span className="tabular-nums text-ink/65 dark:text-ink-dark/65">{i + 1}</span> },
                { title: 'Pelanggan', dataIndex: 'customer' },
                { title: 'Segmen', dataIndex: 'segment', render: (s) => <Tag>{s}</Tag> },
                { title: 'Pesanan', dataIndex: 'orders', align: 'right' },
                { title: 'Omzet tahun ini', dataIndex: 'revenue', align: 'right', render: rupiah, sorter: (a, b) => a.revenue - b.revenue },
                {
                  title: 'Pertumbuhan',
                  dataIndex: 'growth',
                  align: 'right',
                  render: (g) => <Tag color={g >= 0 ? 'success' : 'error'}>{`${g >= 0 ? '+' : '−'}${Math.abs(g)}%`}</Tag>,
                },
                {
                  title: 'Porsi omzet',
                  key: 'share',
                  width: 160,
                  render: (_, r) => <Progress percent={Math.round((r.revenue / YEAR_REVENUE) * 100)} size="small" aria-label={`Porsi omzet ${r.customer}`} />,
                },
              ]}
            />
          </Card>
        </Col>
      </Row>
    </SalesShell>
  );
}
