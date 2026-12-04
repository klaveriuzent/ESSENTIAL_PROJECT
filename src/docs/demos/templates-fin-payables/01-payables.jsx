/**
 * title: Antrean pembayaran
 * title.en: Payment queue
 * description: Halaman hutang usaha siap salin untuk staf keuangan: empat kotak KPI per status, Tabs per status (perlu verifikasi, siap bayar, dibayar, ditahan) dengan jumlah dan total nilainya, FilterBar, Table dengan jatuh tempo dan sisa SLA, kolom hasil 3-way match (ThreeWayMatch.Badge dari baris yang sama dengan detailnya), dan aksi massal sesuai tab (tandai siap bayar, tahan dengan alasan, jadwalkan pembayaran lewat Modal dengan total dan terbilang). Klik nomor invoice untuk Drawer detail berisi ThreeWayMatch, TaxSummary (PPN, PPh 23, jumlah dibayar), dan bukti pengeluaran dengan AmountInWords.
 * description.en: A ready-to-copy accounts payable page for finance staff: four KPI tiles per status, Tabs per status (to verify, ready to pay, paid, on hold) with their count and total value, FilterBar, a Table with the due date and SLA left, a 3-way match result column (ThreeWayMatch.Badge from the same lines as the detail), and bulk actions that follow the tab (mark ready to pay, hold with a reason, schedule payment in a Modal with the total in figures and words). Click an invoice number for a detail Drawer with ThreeWayMatch, TaxSummary (VAT, PPh 23, amount payable), and a payment voucher with AmountInWords.
 * iframe: 980
 */
import { useMemo, useState } from 'react';
import {
  AmountInWords,
  Button,
  CalendarClockIcon,
  Card,
  CircleCheckIcon,
  CirclePauseIcon,
  Col,
  DatePicker,
  Descriptions,
  DownloadIcon,
  Drawer,
  Dropdown,
  EllipsisIcon,
  EyeIcon,
  FilterBar,
  Form,
  HourglassIcon,
  Modal,
  PlayIcon,
  ReasonModal,
  Row,
  Select,
  SlaBadge,
  Statistic,
  Table,
  Tabs,
  Tag,
  TaxSummary,
  ThreeWayMatch,
  TriangleAlertIcon,
  WalletIcon,
  applyFilters,
  message,
} from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { NOW, SLA_ID, formatDate, rupiah, shortRupiah } from '../templates-shared/_data.js';
import { FIN_APP, FIN_MENU, FIN_NOTIFICATIONS, FIN_USER } from '../templates-fin-shared/_menu.jsx';
import { AP_STATUSES, BANK_ACCOUNTS, FIN_DEPARTMENTS, INVOICES, LOCATIONS, TAX_ID, THREE_WAY_ID, TODAY } from '../templates-fin-shared/_data.js';

const FIELDS = [
  { key: 'vendor', label: 'Vendor', type: 'text' },
  { key: 'department', label: 'Departemen', type: 'select', options: FIN_DEPARTMENTS.map((d) => ({ label: d, value: d })) },
  { key: 'location', label: 'Lokasi', type: 'select', options: LOCATIONS.map((l) => ({ label: l, value: l })) },
  { key: 'payable', label: 'Nilai', type: 'number' },
];
const TOLERANCE = { qtyPercent: 0, pricePercent: 2 };
const TABS = Object.keys(AP_STATUSES);
const sum = (list) => list.reduce((s, r) => s + r.payable, 0);
const shortDate = (v) => new Date(v).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

/** Due date with the time left, or when it was paid / is scheduled. */
function DueCell({ row }) {
  return (
    <span className="block">
      <span className="block tabular-nums">{formatDate(row.due)}</span>
      {row.status === 'paid' ? (
        <span className="block text-xs text-success-strong dark:text-success-light">Dibayar {shortDate(row.paidAt)}</span>
      ) : row.scheduled ? (
        <span className="block text-xs text-primary-strong dark:text-primary-light">Terjadwal {shortDate(row.scheduled)}</span>
      ) : (
        <SlaBadge variant="text" start={row.received} deadline={row.due} warnBefore={5 * 864e5} locale={SLA_ID} className="text-xs" />
      )}
    </span>
  );
}

export default function Demo() {
  const [rows, setRows] = useState(INVOICES);
  const [tab, setTab] = useState('verify');
  const [filters, setFilters] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState([]);
  const [openKey, setOpenKey] = useState(null);
  const [holding, setHolding] = useState(null); // keys to put on hold
  const [scheduling, setScheduling] = useState(null); // keys to schedule
  const [scheduleForm] = Form.useForm();

  const filtered = useMemo(() => applyFilters(rows, filters, FIELDS, search), [rows, filters, search]);
  const byStatus = (s) => filtered.filter((r) => r.status === s);
  const shown = byStatus(tab);
  const open = rows.find((r) => r.key === openKey);
  const unpaid = rows.filter((r) => r.status !== 'paid');
  const overdue = unpaid.filter((r) => r.due < NOW && !r.scheduled);
  const pick = (keys) => rows.filter((r) => keys.includes(r.key));
  // only matched invoices (or within tolerance) can move on to payment
  const verifiable = pick(selected).filter((r) => r.match === 'match' || r.match === 'tolerance');

  const update = (keys, patch, text) => {
    setRows((list) => list.map((r) => (keys.includes(r.key) ? { ...r, ...patch } : r)));
    setSelected([]);
    message.success(text);
  };
  const toSchedule = scheduling ? pick(scheduling) : [];

  const columns = [
    {
      title: 'Invoice',
      dataIndex: 'number',
      width: 170,
      render: (v, r) => (
        <span className="block">
          <button type="button" onClick={() => setOpenKey(r.key)} className="cursor-pointer font-medium text-primary hover:underline focus-visible:underline dark:text-primary-light">
            {v}
          </button>
          <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{r.vendorInvoice}</span>
        </span>
      ),
    },
    {
      title: 'Vendor',
      dataIndex: 'vendor',
      width: 220,
      render: (v, r) => (
        <span className="block min-w-0">
          <span className="block truncate">{v}</span>
          <span className="block text-xs text-ink/65 dark:text-ink-dark/65">
            {r.po} · {r.department}
          </span>
        </span>
      ),
    },
    { title: 'Jatuh tempo', dataIndex: 'due', width: 150, sorter: (a, b) => a.due - b.due, render: (_, r) => <DueCell row={r} /> },
    {
      title: '3-way match',
      dataIndex: 'match',
      width: 140,
      render: (_, r) => <ThreeWayMatch.Badge lines={r.lines} tolerance={TOLERANCE} locale={THREE_WAY_ID} />,
    },
    { title: 'Jumlah dibayar', dataIndex: 'payable', align: 'right', width: 150, sorter: (a, b) => a.payable - b.payable, render: (v) => <span className="tabular-nums">{rupiah(v)}</span> },
    ...(tab === 'hold' ? [{ title: 'Alasan ditahan', dataIndex: 'holdReason', width: 200 }] : []),
    {
      title: <span className="sr-only">Aksi</span>,
      key: 'actions',
      width: 56,
      align: 'center',
      render: (_, r) => (
        <Dropdown
          trigger={['click']}
          placement="bottomRight"
          menu={{
            items: [
              { key: 'view', label: 'Lihat detail', icon: <EyeIcon /> },
              { key: 'ready', label: 'Tandai siap bayar', icon: <CircleCheckIcon />, disabled: r.status !== 'verify' || !['match', 'tolerance'].includes(r.match) },
              { key: 'schedule', label: 'Jadwalkan pembayaran', icon: <CalendarClockIcon />, disabled: r.status !== 'ready' },
              { key: 'release', label: 'Lepas tahanan', icon: <PlayIcon />, disabled: r.status !== 'hold' },
              { type: 'divider' },
              { key: 'hold', label: 'Tahan', icon: <CirclePauseIcon />, danger: true, disabled: r.status === 'paid' || r.status === 'hold' },
            ],
            onClick: ({ key }) => {
              if (key === 'view') setOpenKey(r.key);
              if (key === 'ready') update([r.key], { status: 'ready' }, `${r.number} siap dibayar`);
              if (key === 'schedule') setScheduling([r.key]);
              if (key === 'release') update([r.key], { status: 'verify', holdReason: null }, `${r.number} kembali ke verifikasi`);
              if (key === 'hold') setHolding([r.key]);
            },
          }}
        >
          <Button type="text" size="small" icon={<EllipsisIcon />} aria-label={`Aksi untuk ${r.number}`} />
        </Dropdown>
      ),
    },
  ];

  const tiles = [
    { key: 'verify', icon: <HourglassIcon />, color: 'info', title: 'Perlu verifikasi', list: rows.filter((r) => r.status === 'verify') },
    { key: 'ready', icon: <WalletIcon />, color: 'warning', title: 'Siap bayar', list: rows.filter((r) => r.status === 'ready') },
    { key: 'overdue', icon: <TriangleAlertIcon />, color: 'danger', title: 'Lewat jatuh tempo', list: overdue },
    { key: 'paid', icon: <CircleCheckIcon />, color: 'success', title: 'Sudah dibayar', list: rows.filter((r) => r.status === 'paid') },
  ];

  return (
    <Shell app={FIN_APP} menu={FIN_MENU} user={FIN_USER} notifications={FIN_NOTIFICATIONS} active="ap-queue" title="Antrean pembayaran" breadcrumb={[{ title: 'Hutang usaha', href: '#' }, { title: 'Antrean pembayaran' }]}>
      <Row gutter={[16, 16]} className="mb-4">
        {tiles.map((t) => (
          <Col key={t.key} xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={t.icon} color={t.color} title={t.title} value={sum(t.list)} formatter={shortRupiah} />
              <p className="mt-2 text-xs text-ink/65 dark:text-ink-dark/65">{t.list.length} invoice</p>
            </Card>
          </Col>
        ))}
      </Row>

      <Card>
        <Tabs
          activeKey={tab}
          onChange={(k) => {
            setTab(k);
            setSelected([]);
          }}
          items={TABS.map((s) => ({
            key: s,
            label: (
              <span className="flex items-center gap-1.5">
                {AP_STATUSES[s].label}
                <span className="rounded-full bg-black/[0.06] px-1.5 text-xs text-ink/75 tabular-nums dark:bg-white/10 dark:text-ink-dark/75">{byStatus(s).length}</span>
              </span>
            ),
          }))}
        />

        <FilterBar className="mt-4" fields={FIELDS} value={filters} onChange={setFilters} search={{ placeholder: 'Cari invoice, vendor, PO' }} searchValue={search} onSearch={setSearch} />

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span className="text-ink/65 dark:text-ink-dark/65">
            {shown.length} invoice {AP_STATUSES[tab].label.toLowerCase()} · total <strong className="text-ink tabular-nums dark:text-ink-dark">{rupiah(sum(shown))}</strong>
          </span>
          {tab === 'ready' && <span className="text-ink/65 dark:text-ink-dark/65">{shown.filter((r) => r.scheduled).length} sudah terjadwal</span>}
        </div>

        {selected.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-md border border-primary/30 bg-primary/[0.06] px-3 py-2 text-sm" role="region" aria-label="Aksi untuk invoice terpilih">
            <span className="font-medium">
              {selected.length} invoice · <span className="tabular-nums">{rupiah(sum(pick(selected)))}</span>
            </span>
            <span className="ml-auto flex flex-wrap gap-2">
              {tab === 'verify' && (
                <Button size="small" type="primary" icon={<CircleCheckIcon />} disabled={!verifiable.length} onClick={() => update(verifiable.map((r) => r.key), { status: 'ready' }, `${verifiable.length} invoice siap dibayar`)}>
                  Tandai siap bayar{verifiable.length < selected.length ? ` (${verifiable.length})` : ''}
                </Button>
              )}
              {tab === 'ready' && (
                <Button size="small" type="primary" icon={<CalendarClockIcon />} onClick={() => setScheduling(selected)}>
                  Jadwalkan pembayaran
                </Button>
              )}
              {tab === 'hold' && (
                <Button size="small" icon={<PlayIcon />} onClick={() => update(selected, { status: 'verify', holdReason: null }, `${selected.length} invoice kembali ke verifikasi`)}>
                  Lepas tahanan
                </Button>
              )}
              {(tab === 'verify' || tab === 'ready') && (
                <Button size="small" danger icon={<CirclePauseIcon />} onClick={() => setHolding(selected)}>
                  Tahan
                </Button>
              )}
              <Button size="small" icon={<DownloadIcon />} onClick={() => message.success(`${selected.length} invoice diekspor`)}>
                Ekspor
              </Button>
              <Button size="small" type="text" onClick={() => setSelected([])}>
                Batal pilih
              </Button>
            </span>
          </div>
        )}

        <Table
          className="mt-4"
          rowKey="key"
          dataSource={shown}
          columns={columns}
          rowSelection={tab === 'paid' ? undefined : { selectedRowKeys: selected, onChange: setSelected }}
          pagination={{ pageSize: 8 }}
          scroll={{ x: 'max-content' }}
          size="middle"
        />
      </Card>

      <Drawer
        open={!!open}
        onClose={() => setOpenKey(null)}
        title={open ? `${open.number} · ${open.vendor}` : ''}
        size="large"
        footer={
          open && (
            <div className="flex flex-wrap justify-end gap-2">
              {open.status !== 'paid' && open.status !== 'hold' && (
                <Button danger icon={<CirclePauseIcon />} onClick={() => setHolding([open.key])}>
                  Tahan
                </Button>
              )}
              {open.status === 'hold' && (
                <Button icon={<PlayIcon />} onClick={() => update([open.key], { status: 'verify', holdReason: null }, `${open.number} kembali ke verifikasi`)}>
                  Lepas tahanan
                </Button>
              )}
              {open.status === 'verify' && (
                <Button type="primary" icon={<CircleCheckIcon />} disabled={!['match', 'tolerance'].includes(open.match)} onClick={() => update([open.key], { status: 'ready' }, `${open.number} siap dibayar`)}>
                  Tandai siap bayar
                </Button>
              )}
              {open.status === 'ready' && (
                <Button type="primary" icon={<CalendarClockIcon />} onClick={() => setScheduling([open.key])}>
                  Jadwalkan pembayaran
                </Button>
              )}
            </div>
          )
        }
      >
        {open && (
          <div className="grid gap-5">
            <div className="flex flex-wrap items-center gap-2">
              <Tag color={AP_STATUSES[open.status].color}>{AP_STATUSES[open.status].label}</Tag>
              <ThreeWayMatch.Badge lines={open.lines} tolerance={TOLERANCE} locale={THREE_WAY_ID} showCount />
              {open.status !== 'paid' && !open.scheduled && <SlaBadge start={open.received} deadline={open.due} warnBefore={5 * 864e5} locale={SLA_ID} />}
            </div>
            {open.holdReason && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger-strong dark:text-danger-light">Ditahan: {open.holdReason}</p>}
            <Descriptions
              size="small"
              column={{ xs: 1, sm: 2 }}
              items={[
                { label: 'No. invoice vendor', children: open.vendorInvoice },
                { label: 'Purchase order', children: open.po },
                { label: 'Diterima', children: formatDate(open.received) },
                { label: 'Jatuh tempo', children: formatDate(open.due) },
                { label: 'NPWP', children: open.npwp },
                { label: 'Rekening vendor', children: open.bank },
                { label: 'Departemen', children: `${open.department} · ${open.location}` },
                { label: 'Jadwal bayar', children: open.status === 'paid' ? `Dibayar ${formatDate(open.paidAt)}` : open.scheduled ? formatDate(open.scheduled) : '-' },
              ]}
            />
            <ThreeWayMatch title={`${open.po} · ${open.vendor}`} lines={open.lines} tolerance={TOLERANCE} view="compact" formatter={rupiah} locale={THREE_WAY_ID} />
            <TaxSummary
              lines={open.lines.map((l) => ({ qty: l.invoice.qty, price: l.invoice.price }))}
              pph={open.service ? '23' : undefined}
              locale={TAX_ID}
            />
            <section aria-label="Bukti pengeluaran" className="rounded-lg border border-line p-4 text-sm dark:border-line-dark">
              <div className="mb-3 flex flex-wrap justify-between gap-4">
                <div>
                  <div className="text-xs text-ink/65 dark:text-ink-dark/65">Dibayarkan kepada</div>
                  <div className="font-semibold">{open.vendor}</div>
                  <div className="text-xs text-ink/65 dark:text-ink-dark/65">{open.bank}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-ink/65 dark:text-ink-dark/65">No. bukti</div>
                  <div className="font-semibold">BKK-{open.number.slice(4)}</div>
                </div>
              </div>
              <div className="text-xs text-ink/65 dark:text-ink-dark/65">Uang sejumlah</div>
              <div className="rounded-md bg-ink/5 px-3 py-2 dark:bg-ink-dark/10">
                <AmountInWords value={open.payable} lang="id" capitalize="upper" suffix="saja" label={false} className="font-medium" />
              </div>
              <div className="mt-3 text-right text-base font-semibold tabular-nums">{rupiah(open.payable)}</div>
            </section>
          </div>
        )}
      </Drawer>

      <Modal
        open={!!scheduling}
        title={`Jadwalkan ${toSchedule.length} pembayaran`}
        okText="Jadwalkan"
        cancelText="Batal"
        onCancel={() => setScheduling(null)}
        onOk={() => scheduleForm.submit()}
        destroyOnHidden
      >
        <Form
          form={scheduleForm}
          layout="vertical"
          initialValues={{ date: TODAY, account: BANK_ACCOUNTS[0].value }}
          onFinish={(v) => {
            update(scheduling, { scheduled: v.date }, `${scheduling.length} pembayaran dijadwalkan ${formatDate(v.date)}`);
            setScheduling(null);
          }}
        >
          <Form.Item name="date" label="Tanggal bayar" rules={[{ required: true, message: 'Pilih tanggal bayar' }]}>
            <DatePicker min={TODAY} className="w-full" />
          </Form.Item>
          <Form.Item name="account" label="Dari rekening" rules={[{ required: true, message: 'Pilih rekening' }]}>
            <Select options={BANK_ACCOUNTS} />
          </Form.Item>
        </Form>
        <ul className="mb-3 max-h-40 divide-y divide-line overflow-auto rounded-md border border-line text-sm dark:divide-line-dark dark:border-line-dark">
          {toSchedule.map((r) => (
            <li key={r.key} className="flex gap-3 px-3 py-1.5">
              <span className="min-w-0 flex-1 truncate">
                {r.number} · {r.vendor}
              </span>
              <span className="tabular-nums">{rupiah(r.payable)}</span>
            </li>
          ))}
        </ul>
        <div className="rounded-md bg-ink/5 px-3 py-2 text-sm dark:bg-ink-dark/10">
          <div className="flex justify-between gap-3 font-semibold">
            <span>Total</span>
            <span className="tabular-nums">{rupiah(sum(toSchedule))}</span>
          </div>
          <AmountInWords value={sum(toSchedule)} lang="id" label="Terbilang" className="mt-1 text-ink/75 dark:text-ink-dark/75" />
        </div>
      </Modal>

      <ReasonModal
        open={!!holding}
        title={`Tahan ${holding?.length ?? 0} invoice`}
        description="Invoice yang ditahan tidak ikut jadwal pembayaran sampai dilepas."
        reasons={['Harga invoice di atas PO', 'Barang belum diterima gudang', 'Faktur pajak belum diterima', 'Rekening vendor berubah']}
        required
        danger
        okText="Tahan"
        onOk={(text) => {
          update(holding, { status: 'hold', scheduled: null, holdReason: text }, `${holding.length} invoice ditahan`);
          setHolding(null);
          setOpenKey(null);
        }}
        onCancel={() => setHolding(null)}
      />
    </Shell>
  );
}
