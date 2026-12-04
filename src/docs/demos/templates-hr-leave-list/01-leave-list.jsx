/**
 * title: Daftar pengajuan cuti
 * title.en: Leave request list
 * description: Halaman approver siap salin: tab status dengan jumlahnya (dibuka di "Menunggu"), FilterBar (pencarian + chip filter departemen, jenis cuti, tanggal mulai), Table dengan avatar karyawan, jenis cuti, rentang tanggal, jumlah hari kerja, saldo cuti sebelum dan sesudah, serta sisa SLA keputusan. Setujui atau tolak per baris (tolak meminta alasan lewat ReasonModal) atau sekaligus lewat aksi massal; cuti tahunan yang melebihi saldo tidak ikut disetujui massal. Bingkai aplikasi SDM ada di templates-hr-shared/_menu.jsx.
 * description.en: A ready-to-copy approver page: status tabs with counts (opening on "Waiting"), FilterBar (search + filter chips for department, leave type, start date), Table with the employee avatar, leave type, date range, working days, the leave balance before and after, and the SLA left to decide. Approve or reject per row (reject asks for a reason through ReasonModal) or in bulk; annual leave above the balance is left out of a bulk approval. The HR app frame lives in templates-hr-shared/_menu.jsx.
 * iframe: 780
 */
import { useMemo, useState } from 'react';
import { Avatar, Button, Card, CheckIcon, DownloadIcon, Dropdown, EllipsisIcon, EyeIcon, FilterBar, MessageSquareIcon, ReasonModal, SlaBadge, Table, Tabs, Tag, Tooltip, XIcon, applyFilters, initialsOf, message } from '@/components';
import { HrShell } from '../templates-hr-shared/_menu.jsx';
import { DEPARTMENTS, LEAVES, LEAVE_TYPES, LEAVE_TYPE_OPTIONS, NOW, SLA_ID, STATUSES, formatDate, formatRange } from '../templates-hr-shared/_data.js';

const FIELDS = [
  { key: 'employee', label: 'Karyawan', type: 'text' },
  { key: 'department', label: 'Departemen', type: 'select', options: DEPARTMENTS.map((d) => ({ label: d, value: d })) },
  { key: 'type', label: 'Jenis cuti', type: 'select', options: LEAVE_TYPE_OPTIONS },
  { key: 'start', label: 'Mulai', type: 'date' },
];

const TABS = ['Menunggu', 'Disetujui', 'Ditolak', 'Dibatalkan', 'Semua'];
const REJECT_REASONS = ['Bentrok dengan jadwal tim', 'Saldo cuti tidak cukup', 'Delegasi belum ditentukan', 'Lampiran belum lengkap', 'Periode tutup buku'];

/** Annual leave that would take the balance below zero cannot be approved. */
const short = (r) => LEAVE_TYPES[r.type].balance && r.days > r.balance;

export default function Demo() {
  const [rows, setRows] = useState(LEAVES);
  const [tab, setTab] = useState('Menunggu');
  const [filters, setFilters] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState([]);
  const [rejecting, setRejecting] = useState(null); // keys being rejected

  const filtered = useMemo(() => applyFilters(rows, filters, FIELDS, search), [rows, filters, search]);
  const shown = tab === 'Semua' ? filtered : filtered.filter((r) => r.status === tab);
  const countOf = (t) => (t === 'Semua' ? filtered.length : filtered.filter((r) => r.status === t).length);
  const pick = (keys) => rows.filter((r) => keys.includes(r.key));
  const pending = pick(selected).filter((r) => r.status === 'Menunggu');
  const approvable = pending.filter((r) => !short(r));

  const decide = (status, keys, note) => {
    setRows((list) => list.map((r) => (keys.includes(r.key) ? { ...r, status, note } : r)));
    setSelected((s) => s.filter((k) => !keys.includes(k)));
    const one = keys.length === 1 ? pick(keys)[0] : null;
    message.success(`${one ? `Cuti ${one.employee}` : `${keys.length} pengajuan cuti`} ${status === 'Disetujui' ? 'disetujui' : 'ditolak'}`);
  };
  const approve = (r) => (short(r) ? message.error(`Saldo cuti ${r.employee} tinggal ${r.balance} hari`) : decide('Disetujui', [r.key]));

  const columns = [
    {
      title: 'Karyawan',
      dataIndex: 'employee',
      width: 190,
      render: (name, r) => (
        <span className="flex items-center gap-2">
          <Avatar size="small" variant="gradient">{initialsOf(name)}</Avatar>
          <span className="min-w-0 max-w-36" title={`${r.position} · ${r.department}`}>
            <span className="block truncate font-medium">{name}</span>
            <span className="block truncate text-xs text-ink/65 dark:text-ink-dark/65">
              {r.position} · {r.department}
            </span>
          </span>
        </span>
      ),
    },
    {
      title: 'Jenis',
      dataIndex: 'type',
      width: 130,
      render: (t, r) => (
        <span className="block">
          <Tag color={LEAVE_TYPES[t].color}>Cuti {t.toLowerCase()}</Tag>
          <span className="mt-0.5 block text-xs text-ink/65 dark:text-ink-dark/65">{r.number}</span>
        </span>
      ),
    },
    {
      title: 'Tanggal',
      dataIndex: 'start',
      width: 160,
      sorter: (a, b) => a.start.localeCompare(b.start),
      render: (_, r) => (
        <span className="block">
          <span className="block whitespace-nowrap">{formatRange(r.start, r.end)}</span>
          <span className="block max-w-36 truncate text-xs text-ink/65 dark:text-ink-dark/65" title={r.reason}>
            {r.reason}
          </span>
        </span>
      ),
    },
    { title: 'Hari', dataIndex: 'days', align: 'right', width: 80, sorter: (a, b) => a.days - b.days, render: (d) => <span className="tabular-nums">{d} hari</span> },
    {
      title: 'Saldo cuti',
      key: 'balance',
      width: 115,
      render: (_, r) => {
        if (!LEAVE_TYPES[r.type].balance) return <span className="text-xs text-ink/65 dark:text-ink-dark/65">tidak memotong</span>;
        const after = r.status === 'Menunggu' ? r.balance - r.days : r.balance;
        return r.status === 'Menunggu' ? (
          <span className={`whitespace-nowrap tabular-nums ${after < 0 ? 'font-medium text-danger-strong dark:text-danger-light' : ''}`}>
            {r.balance} → {after} hari
            {after < 0 && <span className="block text-xs">saldo kurang</span>}
          </span>
        ) : (
          <span className="tabular-nums">{after} hari</span>
        );
      },
    },
    // the tab already says the status; the column shows on "Semua", and on "Ditolak" for the reason
    (tab === 'Semua' || tab === 'Ditolak') && {
      title: 'Status',
      dataIndex: 'status',
      width: 140,
      render: (s, r) => (
        <span className="block">
          <Tag color={STATUSES[s]}>{s}</Tag>
          {r.note && <span className="mt-0.5 block max-w-40 truncate text-xs text-ink/65 dark:text-ink-dark/65" title={r.note}>{r.note}</span>}
        </span>
      ),
    },
    (tab === 'Semua' || tab === 'Menunggu') && {
      title: 'SLA',
      key: 'sla',
      width: 110,
      render: (_, r) => (r.status === 'Menunggu' ? <SlaBadge variant="text" start={r.submitted} deadline={r.deadline} locale={SLA_ID} /> : <span className="text-ink/65 dark:text-ink-dark/65">-</span>),
    },
    {
      title: <span className="sr-only">Aksi</span>,
      key: 'actions',
      width: 104,
      align: 'right',
      fixed: 'right',
      render: (_, r) => (
        <span className="flex items-center justify-end gap-1">
          {r.status === 'Menunggu' && (
            <>
              <Tooltip title={short(r) ? 'Saldo tidak cukup' : 'Setujui'}>
                <Button variant="text" color="success" size="small" icon={<CheckIcon />} aria-label={`Setujui cuti ${r.employee}`} onClick={() => approve(r)} />
              </Tooltip>
              <Tooltip title="Tolak">
                <Button type="text" size="small" danger icon={<XIcon />} aria-label={`Tolak cuti ${r.employee}`} onClick={() => setRejecting([r.key])} />
              </Tooltip>
            </>
          )}
          <Dropdown
            trigger={['click']}
            placement="bottomRight"
            menu={{
              items: [
                { key: 'view', label: 'Lihat detail', icon: <EyeIcon /> },
                { key: 'chat', label: 'Kirim pesan ke karyawan', icon: <MessageSquareIcon /> },
              ],
              onClick: ({ key }) => message.info(`${key === 'view' ? 'Membuka' : 'Pesan untuk'} ${r.number}`),
            }}
          >
            <Button type="text" size="small" icon={<EllipsisIcon />} aria-label={`Aksi lain untuk ${r.number}`} />
          </Dropdown>
        </span>
      ),
    },
  ].filter(Boolean);

  return (
    <HrShell active="leave-list" title="Pengajuan cuti" breadcrumb={[{ title: 'Cuti' }, { title: 'Pengajuan cuti' }]}>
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
          <Button icon={<DownloadIcon />} onClick={() => message.success(`${shown.length} pengajuan diekspor`)}>
            Ekspor
          </Button>
        </div>

        <FilterBar className="mt-4" fields={FIELDS} value={filters} onChange={setFilters} search={{ placeholder: 'Cari nama, nomor, alasan' }} searchValue={search} onSearch={setSearch} />

        {selected.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-md border border-primary/30 bg-primary/[0.06] px-3 py-2 text-sm" role="region" aria-label="Aksi untuk pengajuan terpilih">
            <span className="font-medium">{selected.length} pengajuan dipilih</span>
            {approvable.length < selected.length && (
              <span className="text-ink/65 dark:text-ink-dark/65">
                ({approvable.length} bisa disetujui{pending.length > approvable.length ? `, ${pending.length - approvable.length} saldo kurang` : ''})
              </span>
            )}
            <span className="ml-auto flex flex-wrap gap-2">
              <Button size="small" type="primary" icon={<CheckIcon />} disabled={!approvable.length} onClick={() => decide('Disetujui', approvable.map((r) => r.key))}>
                Setujui
              </Button>
              <Button size="small" danger icon={<XIcon />} disabled={!pending.length} onClick={() => setRejecting(pending.map((r) => r.key))}>
                Tolak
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
        open={!!rejecting}
        title={rejecting?.length === 1 ? `Tolak cuti ${pick(rejecting)[0]?.employee}` : `Tolak ${rejecting?.length ?? 0} pengajuan cuti`}
        description="Alasan ini dikirim ke karyawan lewat email dan notifikasi."
        reasons={REJECT_REASONS}
        required
        danger
        okText="Tolak"
        onOk={(reason) => {
          decide('Ditolak', rejecting, reason);
          setRejecting(null);
        }}
        onCancel={() => setRejecting(null)}
      />
      <span className="sr-only">Data per {formatDate(NOW)}</span>
    </HrShell>
  );
}
