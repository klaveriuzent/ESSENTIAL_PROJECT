/**
 * title: Pipeline penjualan
 * title.en: Sales pipeline
 * description: Halaman pipeline siap salin: ringkasan nilai pipeline terbuka, perkiraan tertimbang (nilai x peluang tahap), nilai menang, dan win rate; filter sales, perkiraan closing, dan pencarian; lalu KanbanBoard dengan tahap Prospek sampai Menang/Kalah, total nilai per tahap di judul kolom, dan kartu deal berisi pelanggan, nilai, pemilik, dan tanggal closing (merah bila lewat). Seret kartu (atau Spasi + panah) untuk pindah tahap; pindah ke Kalah meminta alasan lewat ReasonModal. Klik kartu membuka Drawer detail, "Tambah deal" membuka Modal berisi Form. Di ponsel papan bisa digeser ke samping.
 * description.en: A ready-to-copy pipeline page: a summary of the open pipeline value, the weighted forecast (value x stage probability), won value and win rate; filters for sales person, expected close and a search; then a KanbanBoard with the stages Prospect to Won/Lost, the total value per stage in the column title, and deal cards with customer, value, owner and close date (red when past). Drag a card (or Space + arrows) to change its stage; moving it to Lost asks for a reason through ReasonModal. Clicking a card opens a detail Drawer, "Add deal" opens a Modal with a Form. On phones the board scrolls sideways.
 * iframe: 980
 */
import { useMemo, useState } from 'react';
import { CalendarClock, FileText, Plus, Search } from 'lucide-react';
import { Avatar, Button, Card, CurrencyInput, DatePicker, Descriptions, Drawer, Form, Input, KanbanBoard, Modal, Progress, ReasonModal, Select, Statistic, Tag, initialsOf, message } from '@/components';
import { SalesShell } from '../templates-sales-shared/_menu.jsx';
import { CUSTOMERS, DEALS, OPEN_STAGES, SALES_PEOPLE, STAGES } from '../templates-sales-shared/_data.js';
import { NOW, formatDate, rupiah, shortRupiah } from '../templates-shared/_data.js';

const TODAY = new Date(NOW).toISOString().slice(0, 10);
const STAGE = Object.fromEntries(STAGES.map((s) => [s.key, s]));
const TAG_COLOR = { secondary: 'default', info: 'processing', primary: 'blue', warning: 'warning', success: 'success', danger: 'error' };
const OWNERS = [{ label: 'Semua sales', value: 'all' }, ...SALES_PEOPLE.map((p) => ({ label: p.name, value: p.name }))];
// expected close: this month, next month, next quarter (by the YYYY-MM-DD string)
const PERIODS = {
  all: null,
  dec: ['2026-12-01', '2026-12-31'],
  jan: ['2027-01-01', '2027-01-31'],
  q1: ['2027-01-01', '2027-03-31'],
};
const PERIOD_OPTIONS = [
  { label: 'Closing: semua waktu', value: 'all' },
  { label: 'Closing: Desember 2026', value: 'dec' },
  { label: 'Closing: Januari 2027', value: 'jan' },
  { label: 'Closing: kuartal 1 2027', value: 'q1' },
];
const sum = (list, f = (d) => d.value) => list.reduce((s, d) => s + f(d), 0);
const isLate = (d) => OPEN_STAGES.includes(d.column) && d.close < TODAY;

function DealCard({ deal, onOpen }) {
  const late = isLate(deal);
  return (
    <>
      <div className="flex items-center justify-between gap-2 text-xs text-ink/65 dark:text-ink-dark/65">
        <span className="font-medium">{deal.key}</span>
        <span
          className={
            late
              ? 'relative -mr-1 inline-flex items-center gap-1 rounded bg-danger/10 px-1 py-0.5 font-medium text-danger-strong dark:text-danger-light [&_svg]:size-3'
              : 'relative inline-flex items-center gap-1 py-0.5 [&_svg]:size-3'
          }
        >
          <CalendarClock aria-hidden="true" />
          <span>
            <span className="sr-only">{late ? 'Lewat tanggal closing ' : 'Perkiraan closing '}</span>
            {formatDate(deal.close)}
          </span>
        </span>
      </div>
      {/* a real button so keyboard users can open the detail (Space / Enter on the card pick it up to move) */}
      <button
        type="button"
        className="mt-1 block w-full text-left font-medium hover:underline focus-visible:underline"
        onClick={() => onOpen(deal.key)}
        onKeyDown={(e) => e.stopPropagation()}
        aria-label={`Detail ${deal.key} ${deal.customer}`}
      >
        {deal.customer}
      </button>
      <div className="text-sm text-ink/75 dark:text-ink-dark/75">{deal.title}</div>
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1.5 text-xs text-ink/65 dark:text-ink-dark/65">
          <Avatar size={20} variant="gradient" seed={deal.owner}>
            {initialsOf(deal.owner)}
          </Avatar>
          <span className="truncate">{deal.owner.split(' ')[0]}</span>
        </span>
        <span className="text-sm font-semibold tabular-nums">{shortRupiah(deal.value)}</span>
      </div>
    </>
  );
}

export default function Demo() {
  const [deals, setDeals] = useState(DEALS);
  const [owner, setOwner] = useState('all');
  const [period, setPeriod] = useState('all');
  const [search, setSearch] = useState('');
  const [openKey, setOpenKey] = useState(null);
  const [losing, setLosing] = useState(null); // { key, index } waiting for a reason
  const [adding, setAdding] = useState(null); // stage key for the new deal
  const [form] = Form.useForm();

  const shown = useMemo(() => {
    const range = PERIODS[period];
    const q = search.trim().toLowerCase();
    return deals.filter(
      (d) =>
        (owner === 'all' || d.owner === owner) &&
        (!range || (d.close >= range[0] && d.close <= range[1])) &&
        (!q || `${d.customer} ${d.title} ${d.key}`.toLowerCase().includes(q))
    );
  }, [deals, owner, period, search]);

  const open = shown.filter((d) => OPEN_STAGES.includes(d.column));
  const won = shown.filter((d) => d.column === 'menang');
  const lost = shown.filter((d) => d.column === 'kalah');
  const weighted = sum(open, (d) => d.value * STAGE[d.column].prob);
  const winRate = won.length + lost.length ? (won.length / (won.length + lost.length)) * 100 : 0;
  const current = deals.find((d) => d.key === openKey);

  // the board only sees the filtered deals: put the hidden ones back after every move
  const applyMove = (next) => {
    const keys = new Set(next.map((d) => d.key));
    setDeals((all) => [...next, ...all.filter((d) => !keys.has(d.key))]);
  };
  const moveTo = (key, column) => {
    setDeals((all) => all.map((d) => (d.key === key ? { ...d, column } : d)));
    message.success(`${key} dipindah ke ${STAGE[column].title}`);
  };

  const addDeal = async () => {
    let v;
    try {
      v = await form.validateFields();
    } catch {
      return; // the form shows what is missing
    }
    const key = `DL-${String(400 + deals.length).padStart(4, '0')}`;
    const customer = CUSTOMERS.find((c) => c.name === v.customer);
    setDeals((all) => [{ key, column: adding, segment: customer.segment, ...v }, ...all]);
    setAdding(null);
    form.resetFields();
    message.success(`${key} ditambahkan ke ${STAGE[adding].title}`);
  };

  return (
    <SalesShell active="pipeline" title="Pipeline penjualan" breadcrumb={[{ title: 'Penjualan', href: '#' }, { title: 'Pipeline' }]}>
      <Card className="mb-4">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Statistic title={`Pipeline terbuka (${open.length} deal)`} value={shortRupiah(sum(open))} />
          <Statistic title="Perkiraan tertimbang" value={shortRupiah(weighted)} />
          <Statistic title={`Menang (${won.length} deal)`} value={shortRupiah(sum(won))} valueStyle={{ color: 'var(--fg-success)' }} />
          <div>
            <Statistic title="Win rate" value={winRate} precision={0} suffix="%" />
            <Progress percent={Math.round(winRate)} showInfo={false} size="small" className="mt-1" aria-label={`Win rate ${Math.round(winRate)}%`} />
          </div>
        </div>
      </Card>

      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Input
            prefix={<Search aria-hidden="true" />}
            placeholder="Cari pelanggan, deal, nomor"
            aria-label="Cari deal"
            allowClear
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-60"
          />
          <Select options={OWNERS} value={owner} onChange={setOwner} aria-label="Filter sales" className="w-full sm:w-44" />
          <Select options={PERIOD_OPTIONS} value={period} onChange={setPeriod} aria-label="Perkiraan closing" className="w-full sm:w-56" />
          <Button type="primary" icon={<Plus />} className="sm:ml-auto" onClick={() => setAdding('prospek')}>
            Tambah deal
          </Button>
        </div>

        <KanbanBoard
          columns={STAGES}
          items={shown}
          size="small"
          columnWidth="auto"
          height={560}
          onChange={(next, { item, from, to }) => {
            applyMove(next);
            if (from !== to) message.success(`${item.key} dipindah ke ${STAGE[to].title}`);
          }}
          canMove={(item, from, to) => {
            if (to === 'kalah' && from !== 'kalah') {
              setLosing(item.key);
              return false;
            }
            return true;
          }}
          columnExtra={(col, list) => <span className="text-xs font-medium text-ink/75 tabular-nums dark:text-ink-dark/75">{shortRupiah(sum(list))}</span>}
          itemRender={(d) => <DealCard deal={d} onOpen={setOpenKey} />}
          onItemClick={(d) => setOpenKey(d.key)}
          onAddItem={(col) => setAdding(col)}
        />
      </Card>

      <Drawer
        open={!!current}
        title={current ? `${current.key} · ${current.customer}` : ''}
        onClose={() => setOpenKey(null)}
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button onClick={() => setOpenKey(null)}>Tutup</Button>
            <Button type="primary" icon={<FileText />} onClick={() => message.info(`Membuat penawaran untuk ${current?.customer}`)}>
              Buat penawaran
            </Button>
          </div>
        }
      >
        {current && (
          <div className="grid gap-5">
            <div>
              <div className="text-sm text-ink/65 dark:text-ink-dark/65">{current.title}</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums">{rupiah(current.value)}</div>
              <div className="mt-2 flex flex-wrap gap-2">
                <Tag color={TAG_COLOR[STAGE[current.column].color]}>{STAGE[current.column].title}</Tag>
                {isLate(current) && <Tag color="error">Lewat tanggal closing</Tag>}
              </div>
            </div>
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Tahap</span>
              <Select
                value={current.column}
                options={STAGES.map((s) => ({ label: s.title, value: s.key }))}
                onChange={(to) => (to === 'kalah' ? setLosing(current.key) : moveTo(current.key, to))}
                aria-label="Tahap deal"
                className="w-full"
              />
            </label>
            <div>
              <div className="mb-1 flex justify-between text-sm">
                <span className="font-medium">Peluang menang</span>
                <span className="tabular-nums">{Math.round(STAGE[current.column].prob * 100)}%</span>
              </div>
              <Progress percent={STAGE[current.column].prob * 100} showInfo={false} size="small" aria-label="Peluang menang" />
            </div>
            <Descriptions
              column={1}
              size="small"
              items={[
                { label: 'Pelanggan', children: current.customer },
                { label: 'Segmen', children: current.segment },
                { label: 'Pemilik', children: current.owner },
                { label: 'Perkiraan closing', children: formatDate(current.close) },
                { label: 'Nilai tertimbang', children: rupiah(current.value * STAGE[current.column].prob) },
              ]}
            />
          </div>
        )}
      </Drawer>

      <Modal
        open={!!adding}
        title={`Tambah deal${adding ? ` · ${STAGE[adding].title}` : ''}`}
        okText="Simpan"
        cancelText="Batal"
        onOk={addDeal}
        onCancel={() => {
          setAdding(null);
          form.resetFields();
        }}
      >
        <Form form={form} layout="vertical" requiredMark initialValues={{ owner: SALES_PEOPLE[0].name }}>
          <Form.Item name="title" label="Nama deal" rules={[{ required: true, message: 'Nama deal wajib diisi' }]}>
            <Input placeholder="mis. Pengadaan Produk A" />
          </Form.Item>
          <Form.Item name="customer" label="Pelanggan" rules={[{ required: true, message: 'Pilih pelanggan' }]}>
            <Select showSearch placeholder="Pilih pelanggan" options={CUSTOMERS.map((c) => ({ label: c.name, value: c.name }))} />
          </Form.Item>
          <Form.Item name="value" label="Perkiraan nilai" rules={[{ required: true, message: 'Isi perkiraan nilai' }]}>
            <CurrencyInput placeholder="0" className="w-full" />
          </Form.Item>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Form.Item name="owner" label="Pemilik" rules={[{ required: true, message: 'Pilih pemilik' }]}>
              <Select options={SALES_PEOPLE.map((p) => ({ label: p.name, value: p.name }))} />
            </Form.Item>
            <Form.Item name="close" label="Perkiraan closing" rules={[{ required: true, message: 'Isi tanggal' }]}>
              <DatePicker min={TODAY} placeholder="Pilih tanggal" className="w-full" />
            </Form.Item>
          </div>
        </Form>
      </Modal>

      <ReasonModal
        open={!!losing}
        title={`Tandai ${losing ?? ''} kalah`}
        description="Alasan kalah dipakai di laporan win/loss."
        reasons={['Harga kurang bersaing', 'Memilih pemasok lain', 'Anggaran pelanggan ditunda', 'Kebutuhan berubah', 'Tidak ada respons']}
        required
        danger
        okText="Tandai kalah"
        onOk={() => {
          moveTo(losing, 'kalah');
          setLosing(null);
        }}
        onCancel={() => setLosing(null)}
      />
    </SalesShell>
  );
}
