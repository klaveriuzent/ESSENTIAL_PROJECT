/**
 * title: Daftar tiket helpdesk IT
 * title.en: IT helpdesk ticket list
 * description: Halaman antrean tiket siap salin untuk tim IT: ringkasan angka di atas, tab status dengan jumlahnya, filter cepat (tiket saya, belum ditugaskan, lewat SLA, prioritas tinggi) sebagai CheckableTag, FilterBar untuk kategori, prioritas, lokasi, dan tanggal, lalu Table dengan sisa SLA per tiket (SlaBadge), teknisi, dan pilihan baris untuk tugaskan atau tutup massal. Di HP tabel berganti menjadi daftar kartu: geser kanan untuk mengambil tiket, geser kiri untuk menutupnya (SwipeAction; pengguna keyboard cukup Tab ke tombolnya).
 * description.en: A ready-to-copy ticket queue for an IT team: key numbers on top, status tabs with counts, quick filters (my tickets, unassigned, past SLA, high priority) as CheckableTags, FilterBar for category, priority, location and date, then a Table with the SLA left per ticket (SlaBadge), the technician, and row selection to assign or close in bulk. On phones the table becomes a card list: swipe right to take a ticket, left to close it (SwipeAction; keyboard users just Tab to its buttons).
 * iframe: 900
 */
import { useMemo, useState } from 'react';
import { AlarmClockIcon, Avatar, Button, Card, CheckCheckIcon, CheckIcon, Dropdown, EllipsisIcon, Empty, EyeIcon, FilterBar, HandIcon, InboxIcon, PlusIcon, SlaBadge, SwipeAction, Table, Tabs, Tag, UserPlusIcon, XIcon, applyFilters, initialsOf, message } from '@/components';
import { ItgaShell } from '../templates-itga-shared/_menu.jsx';
import { CATEGORIES, LOCATIONS, ME, NOW, PRIORITIES, SLA_ID, TECHNICIANS, TICKETS, TICKET_STATUSES, formatDate } from '../templates-itga-shared/_data.js';

const option = (v) => ({ label: v, value: v });
const FIELDS = [
  { key: 'category', label: 'Kategori', type: 'select', options: CATEGORIES.map(option) },
  { key: 'priority', label: 'Prioritas', type: 'select', options: Object.keys(PRIORITIES).map(option) },
  { key: 'location', label: 'Lokasi', type: 'select', options: LOCATIONS.map(option) },
  { key: 'date', label: 'Dibuat', type: 'date' },
];

const TABS = ['Semua', ...Object.keys(TICKET_STATUSES)];
// tab keys without spaces (they end up in element ids)
const keyOf = (t) => t.split(' ')[0];
const open = (t) => t.status !== 'Selesai';
const QUICK = [
  { key: 'mine', label: 'Tiket saya', test: (t) => t.assignee === ME },
  { key: 'unassigned', label: 'Belum ditugaskan', test: (t) => !t.assignee && open(t) },
  { key: 'late', label: 'Lewat SLA', test: (t) => open(t) && t.deadline < NOW },
  { key: 'urgent', label: 'Kritis & tinggi', test: (t) => t.priority === 'Kritis' || t.priority === 'Tinggi' },
];

const techMenu = (onPick) => ({
  items: TECHNICIANS.map((name) => ({ key: name, label: name === ME ? `${name} (saya)` : name, icon: <Avatar size={20} variant="gradient">{initialsOf(name)}</Avatar> })),
  onClick: ({ key }) => onPick(key),
});

function Person({ name, sub }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <Avatar size="small" variant="gradient">{initialsOf(name)}</Avatar>
      <span className="min-w-0">
        <span className="block truncate">{name}</span>
        {sub && <span className="block truncate text-xs text-ink/65 dark:text-ink-dark/65">{sub}</span>}
      </span>
    </span>
  );
}

function Sla({ t, variant = 'text' }) {
  return <SlaBadge variant={variant} start={t.created} deadline={t.deadline} doneAt={t.doneAt} locale={SLA_ID} />;
}

export default function Demo() {
  const [rows, setRows] = useState(TICKETS);
  const [tab, setTab] = useState('Semua');
  const [quick, setQuick] = useState([]);
  const [filters, setFilters] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState([]);
  const [more, setMore] = useState(8);

  const filtered = useMemo(() => {
    const tests = QUICK.filter((q) => quick.includes(q.key)).map((q) => q.test);
    return applyFilters(rows, filters, FIELDS, search).filter((t) => tests.every((test) => test(t)));
  }, [rows, filters, search, quick]);
  const shown = tab === 'Semua' ? filtered : filtered.filter((t) => keyOf(t.status) === tab);
  const countOf = (s) => (s === 'Semua' ? filtered.length : filtered.filter((t) => t.status === s).length);

  const openRows = rows.filter(open);
  const stats = [
    { label: 'Tiket terbuka', value: openRows.length, icon: <InboxIcon />, tone: 'bg-primary/10 text-primary-strong dark:bg-primary/20 dark:text-primary-light' },
    { label: 'Lewat SLA', value: openRows.filter((t) => t.deadline < NOW).length, icon: <AlarmClockIcon />, tone: 'bg-danger/10 text-danger-strong dark:bg-danger/20 dark:text-danger-light' },
    { label: 'Belum ditugaskan', value: openRows.filter((t) => !t.assignee).length, icon: <UserPlusIcon />, tone: 'bg-warning/15 text-amber-700 dark:bg-warning/20 dark:text-warning' },
    { label: 'Selesai hari ini', value: rows.filter((t) => t.doneAt && t.doneAt > NOW - 24 * 36e5).length, icon: <CheckCheckIcon />, tone: 'bg-success/10 text-success-strong dark:bg-success/20 dark:text-success-light' },
  ];

  const update = (keys, patch, text) => {
    setRows((list) => list.map((t) => (keys.includes(t.key) ? { ...t, ...patch(t) } : t)));
    setSelected([]);
    message.success(text);
  };
  const assign = (keys, name) => update(keys, (t) => ({ assignee: name, status: t.status === 'Baru' ? 'Dikerjakan' : t.status }), `${keys.length} tiket ditugaskan ke ${name}`);
  const close = (keys) => update(keys, () => ({ status: 'Selesai', doneAt: NOW }), `${keys.length} tiket ditutup`);
  const closable = selected.filter((k) => open(rows.find((t) => t.key === k) ?? {}));

  const columns = [
    {
      title: 'Tiket',
      dataIndex: 'number',
      width: 230,
      render: (v, t) => (
        <span className="block min-w-0">
          <a href="#" className="font-medium text-primary hover:underline dark:text-primary-light">
            {v}
          </a>
          <span className="block truncate">{t.title}</span>
          <span className="block text-xs text-ink/65 dark:text-ink-dark/65">
            {t.category} · {t.location}
          </span>
        </span>
      ),
    },
    { title: 'Pemohon', dataIndex: 'requester', width: 160, render: (name, t) => <Person name={name} sub={t.department} /> },
    {
      title: 'Prioritas',
      dataIndex: 'priority',
      width: 90,
      render: (p) => <Tag color={PRIORITIES[p].color}>{p}</Tag>,
      sorter: (a, b) => Object.keys(PRIORITIES).indexOf(a.priority) - Object.keys(PRIORITIES).indexOf(b.priority),
    },
    {
      title: 'Teknisi',
      dataIndex: 'assignee',
      width: 140,
      render: (name, t) =>
        name ? (
          <Person name={name} />
        ) : (
          <Dropdown trigger={['click']} menu={techMenu((n) => assign([t.key], n))}>
            <Button type="dashed" size="small" block icon={<UserPlusIcon />} aria-label={`Tugaskan ${t.number}`}>
              Tugaskan
            </Button>
          </Dropdown>
        ),
    },
    {
      title: 'Status · SLA',
      key: 'status',
      width: 150,
      sorter: (a, b) => a.deadline - b.deadline,
      render: (_, t) => (
        <span className="flex flex-col items-start gap-1">
          <Tag color={TICKET_STATUSES[t.status]}>{t.status}</Tag>
          <Sla t={t} />
        </span>
      ),
    },
    {
      title: <span className="sr-only">Aksi</span>,
      key: 'actions',
      width: 56,
      align: 'center',
      render: (_, t) => (
        <Dropdown
          trigger={['click']}
          placement="bottomRight"
          menu={{
            items: [
              { key: 'view', label: 'Lihat detail', icon: <EyeIcon /> },
              { key: 'take', label: 'Ambil tiket', icon: <HandIcon />, disabled: t.assignee === ME || !open(t) },
              { type: 'divider' },
              { key: 'close', label: 'Tutup tiket', icon: <CheckIcon />, disabled: !open(t) },
            ],
            onClick: ({ key }) => {
              if (key === 'take') assign([t.key], ME);
              else if (key === 'close') close([t.key]);
              else message.info(`Buka ${t.number}`);
            },
          }}
        >
          <Button type="text" size="small" icon={<EllipsisIcon />} aria-label={`Aksi untuk ${t.number}`} />
        </Dropdown>
      ),
    },
  ];

  return (
    <ItgaShell active="ticket-list" title="Tiket helpdesk" breadcrumb={[{ title: 'Tiket helpdesk' }, { title: 'Semua tiket' }]}>
      <ul className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Ringkasan tiket">
        {stats.map((s) => (
          <li key={s.label} className="flex items-center gap-3 rounded-lg border border-line bg-surface p-3 dark:border-line-dark dark:bg-surface-dark">
            <span className={`grid size-10 shrink-0 place-items-center rounded-lg [&>svg]:size-5 ${s.tone}`} aria-hidden="true">
              {s.icon}
            </span>
            <span className="min-w-0">
              <span className="block text-xl leading-tight font-semibold tabular-nums">{s.value}</span>
              <span className="block truncate text-xs text-ink/65 dark:text-ink-dark/65">{s.label}</span>
            </span>
          </li>
        ))}
      </ul>

      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <Tabs
            activeKey={tab}
            onChange={(k) => {
              setTab(k);
              setSelected([]);
            }}
            items={TABS.map((t) => ({
              key: keyOf(t),
              label: (
                <span className="flex items-center gap-1.5">
                  {t}
                  <span className="rounded-full bg-black/[0.06] px-1.5 text-xs text-ink/75 tabular-nums dark:bg-white/10 dark:text-ink-dark/75">{countOf(t)}</span>
                </span>
              ),
            }))}
            className="min-w-0 basis-full md:basis-0 md:flex-1"
          />
          <Button type="primary" icon={<PlusIcon />} className="w-full md:w-auto">
            Tiket baru
          </Button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Filter cepat">
          <span className="text-sm text-ink/65 dark:text-ink-dark/65">Filter cepat:</span>
          {QUICK.map((q) => (
            <Tag.CheckableTag
              key={q.key}
              checked={quick.includes(q.key)}
              onChange={(on) => setQuick((list) => (on ? [...list, q.key] : list.filter((k) => k !== q.key)))}
              className={`rounded-full px-2.5 py-0.5 ${quick.includes(q.key) ? '' : 'bg-black/[0.05] dark:bg-white/10'}`}
            >
              {q.label}
            </Tag.CheckableTag>
          ))}
        </div>

        <FilterBar className="mt-3" fields={FIELDS} value={filters} onChange={setFilters} search={{ placeholder: 'Cari nomor, judul, pemohon' }} searchValue={search} onSearch={setSearch} extra={`${shown.length} tiket`} />

        {selected.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-md border border-primary/30 bg-primary/[0.06] px-3 py-2 text-sm" role="region" aria-label="Aksi untuk tiket terpilih">
            <span className="font-medium">{selected.length} tiket dipilih</span>
            <span className="ml-auto flex flex-wrap gap-2">
              <Dropdown trigger={['click']} menu={techMenu((n) => assign(selected, n))}>
                <Button size="small" type="primary" icon={<UserPlusIcon />}>
                  Tugaskan ke…
                </Button>
              </Dropdown>
              <Button size="small" icon={<CheckIcon />} disabled={!closable.length} onClick={() => close(closable)}>
                Tutup {closable.length > 0 && closable.length < selected.length ? `(${closable.length})` : ''}
              </Button>
              <Button size="small" type="text" icon={<XIcon />} onClick={() => setSelected([])}>
                Batal pilih
              </Button>
            </span>
          </div>
        )}

        {/* wide screens: a table with row selection */}
        <div className="hidden md:block">
          <Table
            className="mt-4"
            rowKey="key"
            dataSource={shown}
            columns={columns}
            rowSelection={{ selectedRowKeys: selected, onChange: setSelected }}
            pagination={{ pageSize: 8 }}
            scroll={{ x: 'max-content' }}
            size="middle"
          />
        </div>

        {/* phones: cards; swipe right to take, left to close */}
        <div className="mt-4 md:hidden">
          <p className="mb-2 text-xs text-ink/65 dark:text-ink-dark/65">Geser kanan untuk ambil tiket, geser kiri untuk menutup.</p>
          {shown.length === 0 ? (
            <Empty description="Tidak ada tiket yang cocok" />
          ) : (
            <ul className="-mx-4 divide-y divide-line border-y border-line dark:divide-line-dark dark:border-line-dark" aria-label="Daftar tiket">
              {shown.slice(0, more).map((t) => (
                <li key={t.key}>
                  <SwipeAction
                    disabled={!open(t)}
                    leftActions={[{ key: 'take', text: 'Ambil', color: 'primary', icon: <HandIcon /> }]}
                    rightActions={[{ key: 'close', text: 'Tutup', color: 'success', icon: <CheckIcon /> }]}
                    onAction={(a) => (a.key === 'take' ? assign([t.key], ME) : close([t.key]))}
                  >
                    <a href="#" className="block px-4 py-3" aria-label={`${t.number}: ${t.title}`}>
                      <span className="flex items-center gap-2">
                        <span className="text-sm font-semibold">{t.number}</span>
                        <Tag color={PRIORITIES[t.priority].color}>{t.priority}</Tag>
                        <span className="ml-auto">
                          <Sla t={t} />
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate text-sm">{t.title}</span>
                      <span className="mt-1 flex items-center gap-2 text-xs text-ink/65 dark:text-ink-dark/65">
                        <span className="truncate">
                          {t.requester} · {t.category}
                        </span>
                        <span className="ml-auto flex shrink-0 items-center gap-1.5">
                          <Tag color={TICKET_STATUSES[t.status]}>{t.status}</Tag>
                          {t.assignee ? (
                            <span title={`Teknisi: ${t.assignee}`}>
                              <Avatar size={22} variant="gradient" seed={t.assignee}>
                                {initialsOf(t.assignee)}
                              </Avatar>
                              <span className="sr-only">Teknisi {t.assignee}</span>
                            </span>
                          ) : (
                            <span className="text-xs">tanpa teknisi</span>
                          )}
                        </span>
                      </span>
                    </a>
                  </SwipeAction>
                </li>
              ))}
            </ul>
          )}
          {shown.length > more && (
            <Button block className="mt-3" onClick={() => setMore((n) => n + 8)}>
              Tampilkan lebih banyak ({shown.length - more} lagi)
            </Button>
          )}
        </div>
      </Card>
      <span className="sr-only">Data per {formatDate(NOW)}</span>
    </ItgaShell>
  );
}
