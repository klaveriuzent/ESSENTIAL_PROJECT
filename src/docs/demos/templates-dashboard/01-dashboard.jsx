/**
 * title: Dashboard purchasing
 * title.en: Purchasing dashboard
 * description: Halaman dashboard siap salin: empat kotak KPI (Statistic variant tile dengan tren dan grafik mini), nilai PR vs PO per bulan (Column), komposisi status PR (Pie), lama approval (Line), pemakaian budget per departemen (Progress), dan antrean approval yang paling dekat batas SLA. Grid menyusun ulang kotak di layar sempit.
 * description.en: A ready-to-copy dashboard: four KPI tiles (Statistic tile variant with trends and small charts), request vs order value per month (Column), request status mix (Pie), approval time (Line), budget use per department (Progress), and the approval queue closest to its SLA. The grid restacks the tiles on narrow screens.
 * iframe: 980
 */
import { Card, CircleCheckIcon, ClipboardListIcon, Col, Column, HourglassIcon, Line, Pie, Progress, Row, SlaBadge, Statistic, Table, Tag, Tiny, WalletIcon } from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { BUDGETS, MONTHS, PR_BY_STATUS, REQUESTS, SPEND_BY_MONTH, STATUSES, WEEKLY_APPROVAL_HOURS, WEEKLY_PR, SLA_ID, rupiah, shortRupiah } from '../templates-shared/_data.js';

const queue = REQUESTS.filter((r) => r.status === 'Diajukan')
  .sort((a, b) => a.deadline - b.deadline)
  .slice(0, 5);
const approvalHours = MONTHS.map((month, i) => ({ month, hours: [34, 31, 29, 27, 24, 21][i] }));

export default function Demo() {
  return (
    <Shell active="dashboard" title="Dashboard" breadcrumb={[{ title: 'Dashboard' }]}>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic variant="tile" icon={<ClipboardListIcon />} color="primary" title="PR bulan ini" value={125} trend={{ value: 12, label: 'vs bulan lalu' }} />
            <Tiny.Area data={WEEKLY_PR} height={32} className="mt-3" aria-label="PR per minggu, 12 minggu terakhir" />
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic variant="tile" icon={<CircleCheckIcon />} color="success" title="Disetujui" value={68.8} precision={1} suffix="%" trend={{ value: 3.4, label: 'vs bulan lalu' }} />
            <Progress percent={68.8} showInfo={false} size="small" className="mt-4" aria-label="Persentase PR disetujui" />
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic variant="tile" icon={<HourglassIcon />} color="warning" title="Rata-rata approval" value={21} suffix="jam" trend={{ value: 12, good: 'down', label: 'vs bulan lalu' }} />
            <Tiny.Line data={WEEKLY_APPROVAL_HOURS} height={32} className="mt-3" aria-label="Lama approval per minggu" />
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic variant="tile" icon={<WalletIcon />} color="info" title="Nilai PO terbit" value={430} prefix="Rp" suffix="jt" trend={{ value: 8, good: 'down', label: 'vs bulan lalu' }} />
            <p className="mt-4 text-xs text-ink/65 dark:text-ink-dark/65">Desember sampai tanggal 4</p>
          </Card>
        </Col>

        <Col xs={24} xl={16}>
          <Card title="Nilai PR dan PO per bulan">
            <Column data={SPEND_BY_MONTH} xField="month" yField="value" colorField="type" height={260} meta={{ value: { alias: 'Nilai', formatter: shortRupiah } }} aria-label="Nilai PR dan PO per bulan" />
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <Card title="Status PR" className="h-full">
            <Pie data={PR_BY_STATUS} angleField="count" colorField="status" innerRadius={0.6} height={260} legend={{ position: 'bottom' }} aria-label="Jumlah PR per status" />
          </Card>
        </Col>

        <Col xs={24} xl={8}>
          <Card title="Budget terpakai" className="h-full">
            <ul className="grid gap-4">
              {BUDGETS.map((b) => {
                const pct = Math.round((b.used / b.total) * 100);
                return (
                  <li key={b.department}>
                    <div className="mb-1 flex items-baseline gap-2 text-sm">
                      <span className="font-medium">{b.department}</span>
                      <span className="ml-auto text-xs text-ink/65 tabular-nums dark:text-ink-dark/65">
                        {shortRupiah(b.used)} / {shortRupiah(b.total)}
                      </span>
                    </div>
                    <Progress percent={pct} size="small" status={pct >= 90 ? 'exception' : 'normal'} aria-label={`Budget ${b.department} terpakai ${pct}%`} />
                  </li>
                );
              })}
            </ul>
          </Card>
        </Col>
        <Col xs={24} xl={16}>
          <Card title="Lama approval (jam)" className="h-full">
            <Line data={approvalHours} xField="month" yField="hours" smooth point area height={220} meta={{ hours: { alias: 'Jam' } }} aria-label="Rata-rata lama approval per bulan" />
          </Card>
        </Col>

        <Col span={24}>
          <Card title="Antrean approval terdekat SLA" extra={<a href="#" className="text-sm text-primary hover:underline dark:text-primary-light">Lihat semua</a>}>
            <Table
              size="small"
              pagination={false}
              rowKey="key"
              dataSource={queue}
              scroll={{ x: 'max-content' }}
              columns={[
                { title: 'Nomor PR', dataIndex: 'number' },
                { title: 'Judul', dataIndex: 'title' },
                { title: 'Departemen', dataIndex: 'department' },
                { title: 'Nilai', dataIndex: 'amount', align: 'right', render: rupiah },
                { title: 'Status', dataIndex: 'status', render: (s) => <Tag color={STATUSES[s]}>{s}</Tag> },
                { title: 'Sisa SLA', key: 'sla', render: (_, r) => <SlaBadge variant="bar" start={r.submitted} deadline={r.deadline} locale={SLA_ID} /> },
              ]}
            />
          </Card>
        </Col>
      </Row>
    </Shell>
  );
}
