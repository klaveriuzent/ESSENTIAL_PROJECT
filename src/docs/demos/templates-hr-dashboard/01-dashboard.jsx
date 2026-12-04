/**
 * title: Dashboard SDM
 * title.en: HR dashboard
 * description: Halaman dashboard SDM siap salin: empat kotak KPI (jumlah karyawan, kehadiran hari ini, karyawan cuti hari ini, pengajuan yang menunggu), Calendar berisi jadwal cuti tim (warna per jenis cuti, pengajuan yang belum diputuskan abu-abu dalam kurung, hari libur merah) dengan daftar cuti pada tanggal yang dipilih, siapa yang cuti hari ini, rincian kehadiran hari ini, tingkat kehadiran per lokasi (Line), jumlah karyawan per departemen (Bar), dan antrean approval cuti yang paling dekat batas SLA.
 * description.en: A ready-to-copy HR dashboard: four KPI tiles (headcount, attendance today, employees on leave today, requests waiting), a Calendar with the team's leave (a color per leave type, undecided requests grey in parentheses, holidays red) and the leave on the picked date, who is on leave today, today's attendance breakdown, the attendance rate per location (Line), headcount per department (Bar), and the leave approval queue closest to its SLA.
 * iframe: 1400
 */
import { useEffect, useState } from 'react';
import { CalendarClock, CalendarOff, UserCheck, Users } from 'lucide-react';
import { Avatar, Bar, Calendar, Card, Col, Line, Progress, Row, SlaBadge, Statistic, Table, Tag, Tiny, initialsOf } from '@/components';
import { HrShell } from '../templates-hr-shared/_menu.jsx';
import {
  ATTENDANCE_BY_WEEK,
  ATTENDANCE_TODAY,
  DAILY_ATTENDANCE,
  HEADCOUNT,
  HEADCOUNT_BY_DEPT,
  HOLIDAYS,
  LEAVES,
  LEAVE_TYPES,
  NOW,
  SLA_ID,
  TODAY,
  addDays,
  datesBetween,
  formatRange,
  isWorkingDay,
} from '../templates-hr-shared/_data.js';

const CAL_LOCALE = {
  today: 'Hari ini',
  month: 'Bulan',
  year: 'Tahun',
  prevMonth: 'Bulan sebelumnya',
  nextMonth: 'Bulan berikutnya',
  prevYear: 'Tahun sebelumnya',
  nextYear: 'Tahun berikutnya',
  months: ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'],
  monthsShort: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
  weekdays: ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'],
  weekdaysNarrow: ['M', 'S', 'S', 'R', 'K', 'J', 'S'],
  more: (n) => `+${n} lainnya`,
  events: (n) => `${n} jadwal`,
};

const firstName = (name) => name.split(' ')[0];
const LEGEND = [
  ...Object.entries(LEAVE_TYPES).map(([type, t]) => ({ label: `Cuti ${type.toLowerCase()}`, color: t.color, key: type })),
  { label: '(Nama) menunggu keputusan', color: 'default', key: 'pending' },
  { label: 'Hari libur', color: 'error', key: 'holiday' },
];

/** True from the sm breakpoint up: the calendar shows names there, dots on phones. */
function useWide(query = '(min-width: 640px)') {
  const [wide, setWide] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return wide;
}

const active = LEAVES.filter((l) => l.status === 'Disetujui' || l.status === 'Menunggu');
const EVENTS = [
  ...Object.entries(HOLIDAYS).map(([date, title]) => ({ key: `h-${date}`, date, title, color: 'danger' })),
  ...active.flatMap((l) =>
    datesBetween(l.start, l.end)
      .filter(isWorkingDay)
      .map((date) => ({
        key: `${l.key}-${date}`,
        date,
        // undecided requests: grey and in parentheses
        title: l.status === 'Menunggu' ? `(${firstName(l.employee)})` : firstName(l.employee),
        color: l.status === 'Menunggu' ? 'default' : LEAVE_TYPES[l.type].color,
        leave: l,
      }))
  ),
];
const onLeave = (date) => active.filter((l) => l.status === 'Disetujui' && l.start <= date && l.end >= date);
const ON_LEAVE_TODAY = onLeave(TODAY);
const queue = LEAVES.filter((l) => l.status === 'Menunggu').sort((a, b) => a.deadline - b.deadline);
const overdue = queue.filter((l) => l.deadline < NOW).length;
const present = ATTENDANCE_TODAY.onTime + ATTENDANCE_TODAY.late + ATTENDANCE_TODAY.remote;
const rate = Math.round((present / HEADCOUNT) * 1000) / 10;
const BREAKDOWN = [
  { label: 'Hadir tepat waktu', value: ATTENDANCE_TODAY.onTime, status: 'success' },
  { label: 'Kerja jarak jauh', value: ATTENDANCE_TODAY.remote, status: 'normal' },
  { label: 'Terlambat', value: ATTENDANCE_TODAY.late, status: 'normal' },
  { label: 'Cuti', value: ATTENDANCE_TODAY.leave, status: 'normal' },
  { label: 'Tanpa keterangan', value: ATTENDANCE_TODAY.absent, status: 'exception' },
];

export default function Demo() {
  const [date, setDate] = useState(TODAY);
  const wide = useWide();
  // shown month and mode; in the month view only that month's leave is passed, so the dimmed
  // days of the months around it stay empty
  const [panel, setPanel] = useState({ month: TODAY.slice(0, 7), mode: 'month' });
  const events = panel.mode === 'month' ? EVENTS.filter((e) => e.date.startsWith(panel.month)) : EVENTS;
  const onDate = EVENTS.filter((e) => e.date === date);

  return (
    <HrShell active="hr-dashboard" title="Dashboard SDM" breadcrumb={[{ title: 'Dashboard' }]}>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic variant="tile" icon={<Users />} color="primary" title="Jumlah karyawan" value={HEADCOUNT} trend={{ value: 1.8, label: 'vs bulan lalu' }} />
            <p className="mt-4 text-xs text-ink/65 dark:text-ink-dark/65">7 departemen · 3 lokasi</p>
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic variant="tile" icon={<UserCheck />} color="success" title="Kehadiran hari ini" value={rate} precision={1} suffix="%" trend={{ value: 0.6, label: 'vs rata-rata' }} />
            <Tiny.Area data={DAILY_ATTENDANCE} height={32} className="mt-3" aria-label="Tingkat kehadiran harian, 12 hari kerja terakhir" />
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic variant="tile" icon={<CalendarOff />} color="info" title="Cuti hari ini" value={ON_LEAVE_TODAY.length} suffix="orang" />
            <p className="mt-4 text-xs text-ink/65 dark:text-ink-dark/65">{onLeave(addDays(TODAY, 3)).length} orang cuti pada Senin depan</p>
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic variant="tile" icon={<CalendarClock />} color="warning" title="Menunggu approval" value={queue.length} suffix="pengajuan" />
            <p className="mt-4 text-xs text-ink/65 dark:text-ink-dark/65">{overdue} melewati batas SLA 2 hari kerja</p>
          </Card>
        </Col>

        <Col xs={24} xl={16}>
          <Card title="Kalender cuti tim" className="h-full">
            <Calendar value={date} onChange={setDate} onPanelChange={(d, mode) => setPanel({ month: d.slice(0, 7), mode })} events={events} fullscreen={wide} maxEvents={2} firstDayOfWeek={1} locale={CAL_LOCALE} aria-label="Kalender cuti tim" className={wide ? undefined : 'mx-auto max-w-sm'} />
            <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Keterangan warna">
              {LEGEND.map((l) => (
                <li key={l.key}>
                  <Tag color={l.color}>{l.label}</Tag>
                </li>
              ))}
            </ul>
            <div className="mt-4 rounded-lg border border-line p-3 text-sm dark:border-line-dark" aria-live="polite">
              <p className="font-medium">
                {formatRange(date, date)} · {onDate.length ? `${onDate.length} jadwal` : 'tidak ada yang cuti'}
              </p>
              {onDate.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {onDate.map((e) => (
                    <li key={e.key}>
                      <Tag color={e.leave ? (e.leave.status === 'Menunggu' ? 'default' : LEAVE_TYPES[e.leave.type].color) : 'error'}>{e.leave ? `${e.leave.employee} · cuti ${e.leave.type.toLowerCase()}${e.leave.status === 'Menunggu' ? ' (menunggu)' : ''}` : e.title}</Tag>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <div className="grid h-full grid-rows-[auto_1fr] gap-4">
            <Card title="Sedang cuti hari ini" extra={<Tag color="info">{ON_LEAVE_TODAY.length} orang</Tag>}>
              <ul className="grid gap-3">
                {ON_LEAVE_TODAY.map((l) => (
                  <li key={l.key} className="flex items-center gap-3">
                    <Avatar size="small" variant="gradient">{initialsOf(l.employee)}</Avatar>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{l.employee}</span>
                      <span className="block truncate text-xs text-ink/65 dark:text-ink-dark/65">
                        {l.department} · sampai {formatRange(l.end, l.end)}
                      </span>
                    </span>
                    <Tag color={LEAVE_TYPES[l.type].color}>{l.type}</Tag>
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="Kehadiran hari ini">
              <ul className="grid gap-3">
                {BREAKDOWN.map((b) => (
                  <li key={b.label}>
                    <div className="mb-1 flex items-baseline gap-2 text-sm">
                      <span>{b.label}</span>
                      <span className="ml-auto text-xs text-ink/65 tabular-nums dark:text-ink-dark/65">
                        {b.value} / {HEADCOUNT}
                      </span>
                    </div>
                    <Progress percent={(b.value / HEADCOUNT) * 100} showInfo={false} size="small" status={b.status} aria-label={`${b.label}: ${b.value} dari ${HEADCOUNT} karyawan`} />
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </Col>

        <Col xs={24} xl={16}>
          <Card title="Ketidakhadiran per lokasi (%)" extra={<span className="text-xs text-ink/65 dark:text-ink-dark/65">makin rendah makin baik</span>} className="h-full">
            {/* relative + overflow-hidden keeps the chart's screen-reader table inside the card on phones */}
            <div className="relative overflow-hidden">
              <Line data={ATTENDANCE_BY_WEEK} xField="week" yField="absence" colorField="location" smooth point height={260} meta={{ absence: { alias: 'Tidak hadir', formatter: (v) => `${v.toLocaleString('id-ID')}%` } }} aria-label="Persentase ketidakhadiran mingguan per lokasi" />
            </div>
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <Card title="Karyawan per departemen" className="h-full">
            <Bar data={HEADCOUNT_BY_DEPT} xField="count" yField="department" label meta={{ count: { alias: 'Karyawan' }, department: { alias: 'Departemen' } }} aria-label="Jumlah karyawan per departemen" />
          </Card>
        </Col>

        <Col span={24}>
          <Card title="Pengajuan cuti terdekat SLA" extra={<a href="#" className="text-sm text-primary hover:underline dark:text-primary-light">Lihat semua</a>}>
            <Table
              size="small"
              pagination={false}
              rowKey="key"
              dataSource={queue.slice(0, 5)}
              scroll={{ x: 'max-content' }}
              columns={[
                {
                  title: 'Karyawan',
                  dataIndex: 'employee',
                  render: (name, r) => (
                    <span className="flex items-center gap-2">
                      <Avatar size="small" variant="gradient">{initialsOf(name)}</Avatar>
                      <span className="min-w-0">
                        <span className="block truncate">{name}</span>
                        <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{r.department}</span>
                      </span>
                    </span>
                  ),
                },
                { title: 'Jenis', dataIndex: 'type', render: (t) => <Tag color={LEAVE_TYPES[t].color}>Cuti {t.toLowerCase()}</Tag> },
                { title: 'Tanggal', key: 'range', render: (_, r) => <span className="whitespace-nowrap">{formatRange(r.start, r.end)}</span> },
                { title: 'Hari kerja', dataIndex: 'days', align: 'right', render: (d) => `${d} hari` },
                { title: 'Sisa SLA', key: 'sla', render: (_, r) => <SlaBadge variant="bar" start={r.submitted} deadline={r.deadline} locale={SLA_ID} /> },
              ]}
            />
          </Card>
        </Col>
      </Row>
    </HrShell>
  );
}
