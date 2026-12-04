/**
 * title: Daftar Purchase Request
 * title.en: Purchase request list
 * description: Halaman daftar siap salin: tab status dengan jumlahnya, FilterBar (pencarian + chip filter), Table dengan pilihan baris, aksi massal yang muncul saat ada baris terpilih (setujui, tolak dengan alasan, ekspor), sisa SLA per PR, dan menu aksi per baris. Bingkai aplikasi (AdminLayout, header, sidebar) ada di templates-shared/_shell.jsx.
 * description.en: A ready-to-copy list page: status tabs with counts, FilterBar (search + filter chips), Table with row selection, bulk actions that appear once rows are selected (approve, reject with a reason, export), the SLA left per request, and an action menu per row. The app frame (AdminLayout, header, sidebar) lives in templates-shared/_shell.jsx.
 * iframe: 760
 */
import { useMemo, useState } from 'react';
import { Avatar, Button, Card, CheckIcon, CopyIcon, DownloadIcon, Dropdown, EllipsisIcon, EyeIcon, FilterBar, PencilIcon, PlusIcon, ReasonModal, SlaBadge, Table, Tabs, Tag, Trash2Icon, XIcon, applyFilters, initialsOf, message } from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { DEPARTMENTS, NOW, REQUESTS, STATUSES, formatDate, SLA_ID, rupiah } from '../templates-shared/_data.js';

const FIELDS = [
  { key: 'number', label: 'Nomor PR', type: 'text' },
  { key: 'department', label: 'Departemen', type: 'select', options: DEPARTMENTS.map((d) => ({ label: d, value: d })) },
  { key: 'amount', label: 'Nilai', type: 'number' },
  { key: 'date', label: 'Tanggal', type: 'date' },
];

const TABS = ['Semua', ...Object.keys(STATUSES)];

export default function Demo() {
  const [rows, setRows] = useState(REQUESTS);
  const [tab, setTab] = useState('Semua');
  const [filters, setFilters] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState([]);
  const [rejecting, setRejecting] = useState(false);

  const filtered = useMemo(() => applyFilters(rows, filters, FIELDS, search), [rows, filters, search]);
  const shown = tab === 'Semua' ? filtered : filtered.filter((r) => r.status === tab);
  const countOf = (t) => (t === 'Semua' ? filtered.length : filtered.filter((r) => r.status === t).length);
  // only submitted requests can be decided in bulk
  const decidable = selected.filter((k) => rows.find((r) => r.key === k)?.status === 'Diajukan');

  const decide = (status, keys) => {
    setRows((list) => list.map((r) => (keys.includes(r.key) ? { ...r, status } : r)));
    setSelected([]);
    message.success(`${keys.length} PR ${status === 'Disetujui' ? 'disetujui' : 'ditolak'}`);
  };

  const columns = [
    {
      title: 'Nomor PR',
      dataIndex: 'number',
      width: 150,
      render: (v) => (
        <a href="#" className="font-medium text-primary hover:underline dark:text-primary-light">
          {v}
        </a>
      ),
    },
    { title: 'Judul', dataIndex: 'title', width: 220, ellipsis: true },
    {
      title: 'Pemohon',
      dataIndex: 'requester',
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
    { title: 'Tanggal', dataIndex: 'date', width: 120, render: formatDate, sorter: (a, b) => a.date.localeCompare(b.date) },
    { title: 'Nilai', dataIndex: 'amount', align: 'right', width: 150, render: rupiah, sorter: (a, b) => a.amount - b.amount },
    { title: 'Status', dataIndex: 'status', width: 110, render: (s) => <Tag color={STATUSES[s]}>{s}</Tag> },
    {
      title: 'SLA',
      key: 'sla',
      width: 120,
      render: (_, r) => (r.status === 'Diajukan' ? <SlaBadge variant="text" start={r.submitted} deadline={r.deadline} locale={SLA_ID} /> : <span className="text-ink/65 dark:text-ink-dark/65">-</span>),
    },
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
              { key: 'edit', label: 'Ubah', icon: <PencilIcon />, disabled: r.status !== 'Draft' && r.status !== 'Revisi' },
              { key: 'copy', label: 'Duplikat', icon: <CopyIcon /> },
              { type: 'divider' },
              { key: 'delete', label: 'Hapus', icon: <Trash2Icon />, danger: true, disabled: r.status !== 'Draft' },
            ],
            onClick: ({ key }) => {
              if (key === 'delete') setRows((list) => list.filter((x) => x.key !== r.key));
              else message.info(`${key}: ${r.number}`);
            },
          }}
        >
          <Button type="text" size="small" icon={<EllipsisIcon />} aria-label={`Aksi untuk ${r.number}`} />
        </Dropdown>
      ),
    },
  ];

  return (
    <Shell active="pr-list" title="Purchase Request" breadcrumb={[{ title: 'Purchase Request' }, { title: 'Daftar PR' }]}>
      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <Tabs
            activeKey={tab}
            onChange={(k) => {
              setTab(k);
              setSelected([]);
            }}
            items={TABS.map((t) => ({
              key: t,
              label: (
                <span className="flex items-center gap-1.5">
                  {t}
                  <span className="rounded-full bg-black/[0.06] px-1.5 text-xs text-ink/75 tabular-nums dark:bg-white/10 dark:text-ink-dark/75">{countOf(t)}</span>
                </span>
              ),
            }))}
            className="min-w-0 flex-1"
          />
          <Button type="primary" icon={<PlusIcon />}>
            Buat PR
          </Button>
        </div>

        <FilterBar className="mt-4" fields={FIELDS} value={filters} onChange={setFilters} search={{ placeholder: "Cari nomor, judul, pemohon" }} searchValue={search} onSearch={setSearch} />

        {selected.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-md border border-primary/30 bg-primary/[0.06] px-3 py-2 text-sm" role="region" aria-label="Aksi untuk PR terpilih">
            <span className="font-medium">{selected.length} PR dipilih</span>
            {decidable.length < selected.length && <span className="text-ink/65 dark:text-ink-dark/65">({decidable.length} bisa diputuskan)</span>}
            <span className="ml-auto flex flex-wrap gap-2">
              <Button size="small" type="primary" icon={<CheckIcon />} disabled={!decidable.length} onClick={() => decide('Disetujui', decidable)}>
                Setujui
              </Button>
              <Button size="small" danger icon={<XIcon />} disabled={!decidable.length} onClick={() => setRejecting(true)}>
                Tolak
              </Button>
              <Button size="small" icon={<DownloadIcon />} onClick={() => message.success(`${selected.length} PR diekspor`)}>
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
          rowSelection={{ selectedRowKeys: selected, onChange: setSelected }}
          pagination={{ pageSize: 8 }}
          scroll={{ x: 'max-content' }}
          size="middle"
        />
      </Card>

      <ReasonModal
        open={rejecting}
        title={`Tolak ${decidable.length} PR`}
        description="Alasan ini dikirim ke setiap pemohon."
        reasons={['Anggaran tidak cukup', 'Spesifikasi kurang jelas', 'Sudah ada stok', 'Perlu penawaran pembanding']}
        required
        danger
        okText="Tolak"
        onOk={() => {
          decide('Ditolak', decidable);
          setRejecting(false);
        }}
        onCancel={() => setRejecting(false)}
      />
      <span className="sr-only">Data per {formatDate(NOW)}</span>
    </Shell>
  );
}
