/**
 * title: Riwayat perubahan
 * title.en: Audit log
 * description: Halaman jejak audit siap salin: siapa mengubah apa dan kapan. Filter tanggal lewat RangePicker dengan pilihan cepat, pengguna, modul, jenis aksi (pilihan ganda), dan pencarian nomor atau nama data. Table dikelompokkan per hari (groupBy), dengan jam, pengguna, aksi berwarna, modul, data, dan ringkasan field yang berubah; kolom IP bisa ditampilkan lewat pilihan kolom dan semuanya bisa diekspor ke Excel. Klik baris atau nomor data untuk Drawer detail: Descriptions (waktu, pengguna, IP, perangkat, catatan), DiffViewer per field yang membandingkan sebelum dan sesudah (bisa hanya yang berubah), dan Timeline riwayat data yang sama untuk berpindah ke perubahan lain. Bingkai aplikasi memakai templates-shared/_shell.jsx dengan menu dari templates-common-shared/_menu.jsx.
 * description.en: A ready-to-copy audit trail page: who changed what and when. A date filter through RangePicker with quick ranges, the user, the module, the kind of action (multiple choice), and a search on the record number or name. The Table is grouped per day (groupBy), with the time, user, colored action, module, record, and a summary of the changed fields; the IP column can be shown through the column chooser and everything exports to Excel. Click a row or the record number for a detail Drawer: Descriptions (time, user, IP, device, note), a field-by-field DiffViewer comparing before and after (optionally only the changes), and a Timeline of the same record's history to move to another change. The app frame uses templates-shared/_shell.jsx with the menu from templates-common-shared/_menu.jsx.
 * iframe: 900
 */
import { useMemo, useState } from 'react';
import { Alert, Avatar, Button, Card, ConfigProvider, DatePicker, Descriptions, DiffViewer, Drawer, FilterXIcon, HistoryIcon, Input, SearchIcon, Select, Switch, Table, Tag, Timeline, idID, initialsOf } from '@/components';
import { CommonShell } from '../templates-common-shared/_menu.jsx';
import { AUDIT_ACTIONS, AUDIT_FIELDS, AUDIT_LOG, AUDIT_MODULES, formatDate, formatDateTime, formatDay, formatTime, isoDay, rupiah } from '../templates-common-shared/_data.js';

const option = (v) => ({ label: v, value: v });
const USERS = [...new Set(AUDIT_LOG.map((e) => e.user))].sort();
const hasDiff = (e) => !!(e.before || e.after);
const keysOf = (e) => [...new Set([...Object.keys(e.before ?? {}), ...Object.keys(e.after ?? {})])];
const changedKeys = (e) => keysOf(e).filter((k) => (e.before ?? {})[k] !== (e.after ?? {})[k]);
const fieldLabel = (k) => AUDIT_FIELDS[k]?.label ?? k;
const fieldValue = (k, v) => {
  if (v == null || v === '') return '';
  const f = AUDIT_FIELDS[k];
  return f?.money ? rupiah(v) : f?.render ? f.render(v) : String(v);
};

/** One line that says what changed. */
function summaryOf(e) {
  if (e.action === 'create') return 'Data baru dibuat';
  if (e.action === 'delete') return 'Data dihapus';
  if (!hasDiff(e)) return e.note ?? '-';
  const keys = changedKeys(e);
  if (keys.length === 1) {
    const k = keys[0];
    if (k === 'permissions') return 'Hak akses diubah';
    return `${fieldLabel(k)}: ${fieldValue(k, e.before?.[k]) || '(kosong)'} → ${fieldValue(k, e.after?.[k]) || '(kosong)'}`;
  }
  return `${keys.length} field diubah: ${keys.map(fieldLabel).join(', ')}`;
}

function Person({ name }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <Avatar size="small" variant="gradient">
        {initialsOf(name)}
      </Avatar>
      <span className="truncate">{name}</span>
    </span>
  );
}

export default function Demo() {
  const [range, setRange] = useState(null);
  const [user, setUser] = useState();
  const [moduleName, setModuleName] = useState();
  const [actions, setActions] = useState([]);
  const [search, setSearch] = useState('');
  const [openKey, setOpenKey] = useState(null);
  const [onlyChanged, setOnlyChanged] = useState(false);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return AUDIT_LOG.filter((e) => {
      const day = isoDay(e.time);
      return (
        (!range || (day >= range[0] && day <= range[1])) &&
        (!user || e.user === user) &&
        (!moduleName || e.module === moduleName) &&
        (!actions.length || actions.includes(e.action)) &&
        (!q || e.record.id.toLowerCase().includes(q) || e.record.label.toLowerCase().includes(q))
      );
    });
  }, [range, user, moduleName, actions, search]);
  const filtered = !!(range || user || moduleName || actions.length || search);
  const reset = () => {
    setRange(null);
    setUser(undefined);
    setModuleName(undefined);
    setActions([]);
    setSearch('');
  };

  const open = AUDIT_LOG.find((e) => e.key === openKey);
  const history = open ? AUDIT_LOG.filter((e) => e.record.id === open.record.id && e.module === open.module) : [];

  const columns = [
    { title: 'Jam', dataIndex: 'time', width: 80, render: (t) => <span className="tabular-nums">{formatTime(t)}</span>, exportValue: (t) => new Date(t), exportNumFmt: 'dd/mm/yyyy hh:mm' },
    { title: 'Pengguna', dataIndex: 'user', width: 180, render: (name) => <Person name={name} /> },
    { title: 'Aksi', dataIndex: 'action', width: 110, render: (a) => <Tag color={AUDIT_ACTIONS[a].color}>{AUDIT_ACTIONS[a].label}</Tag>, exportValue: (a) => AUDIT_ACTIONS[a].label },
    { title: 'Modul', dataIndex: 'module', width: 160 },
    {
      title: 'Data',
      key: 'record',
      width: 230,
      exportValue: (_, e) => `${e.record.id} · ${e.record.label}`,
      render: (_, e) => (
        <span className="block min-w-0">
          <button
            type="button"
            onClick={(ev) => {
              ev.stopPropagation();
              setOpenKey(e.key);
            }}
            className="cursor-pointer font-medium text-primary hover:underline focus-visible:underline dark:text-primary-light"
            aria-label={`Lihat detail perubahan ${e.record.id} ${formatDateTime(e.time)}`}
          >
            {e.record.id}
          </button>
          <span className="block truncate text-xs text-ink/65 dark:text-ink-dark/65">{e.record.label}</span>
        </span>
      ),
    },
    { title: 'Perubahan', key: 'summary', width: 320, render: (_, e) => <span className="line-clamp-2 text-sm">{summaryOf(e)}</span>, exportValue: (_, e) => summaryOf(e) },
    { title: 'Alamat IP', dataIndex: 'ip', width: 110, hidden: true },
  ];

  const fields = open ? keysOf(open).map((k) => ({ key: k, label: fieldLabel(k), render: (v) => fieldValue(k, v) })) : [];

  return (
    <ConfigProvider locale={idID}>
      <CommonShell active="audit-log" title="Riwayat perubahan" breadcrumb={[{ title: 'Administrasi', href: '#' }, { title: 'Riwayat perubahan' }]}>
        <Card>
          <div className="flex flex-wrap items-center gap-3">
            <DatePicker.RangePicker value={range} onChange={setRange} presets={['today', 'yesterday', 'last7Days', 'thisMonth']} placeholder={['Dari tanggal', 'Sampai tanggal']} aria-label="Rentang tanggal" className="w-full sm:w-72" />
            <Select value={user} onChange={setUser} allowClear showSearch placeholder="Semua pengguna" aria-label="Pengguna" options={USERS.map(option)} className="w-full sm:w-48" />
            <Select value={moduleName} onChange={setModuleName} allowClear placeholder="Semua modul" aria-label="Modul" options={AUDIT_MODULES.map(option)} className="w-full sm:w-48" />
            <Select
              mode="multiple"
              value={actions}
              onChange={setActions}
              allowClear
              placeholder="Semua aksi"
              aria-label="Jenis aksi"
              options={Object.entries(AUDIT_ACTIONS).map(([value, a]) => ({ label: a.label, value }))}
              className="w-full sm:w-56"
            />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} prefix={<SearchIcon />} allowClear placeholder="Cari nomor atau nama data" aria-label="Cari nomor atau nama data" className="w-full sm:w-60" />
            {filtered && (
              <Button type="text" icon={<FilterXIcon />} onClick={reset}>
                Hapus filter
              </Button>
            )}
          </div>

          <Table
            className="mt-4"
            rowKey="key"
            dataSource={shown}
            columns={columns}
            groupBy={(e) => isoDay(e.time)}
            groupRender={(_, list) => formatDay(list[0].time)}
            onRow={(e) => ({ onClick: () => setOpenKey(e.key), className: 'cursor-pointer' })}
            pagination={{ pageSize: 15, showTotal: (t) => `${t} aktivitas` }}
            scroll={{ x: 'max-content' }}
            size="middle"
            columnChooser
            exportable={{ filename: 'riwayat-perubahan', formats: ['xlsx', 'csv'], sheetName: 'Riwayat', separator: ';' }}
            aria-label="Riwayat perubahan"
            locale={{ emptyText: 'Tidak ada aktivitas yang cocok dengan filter' }}
          />
        </Card>

        <Drawer open={!!open} onClose={() => setOpenKey(null)} size="large" title={open ? `${AUDIT_ACTIONS[open.action].label} · ${open.record.id}` : ''}>
          {open && (
            <div className="grid gap-5">
              <Descriptions
                size="small"
                column={{ xs: 1, sm: 2 }}
                items={[
                  { label: 'Waktu', children: formatDateTime(open.time) },
                  { label: 'Pengguna', children: <Person name={open.user} /> },
                  { label: 'Aksi', children: <Tag color={AUDIT_ACTIONS[open.action].color}>{AUDIT_ACTIONS[open.action].label}</Tag> },
                  { label: 'Modul', children: open.module },
                  { label: 'Data', children: `${open.record.id} · ${open.record.label}` },
                  { label: 'Alamat IP · perangkat', children: `${open.ip} · ${open.device}` },
                  ...(open.note ? [{ label: 'Catatan', children: open.note, span: 2 }] : []),
                ]}
              />

              {hasDiff(open) ? (
                <section aria-label="Sebelum dan sesudah" className="grid gap-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="flex-1 text-sm font-semibold">Sebelum dan sesudah</h3>
                    {open.before && open.after && (
                      <label htmlFor="audit-only-changed" className="flex cursor-pointer items-center gap-2 text-sm">
                        <Switch id="audit-only-changed" size="small" checked={onlyChanged} onChange={setOnlyChanged} />
                        Hanya yang berubah
                      </label>
                    )}
                  </div>
                  <DiffViewer oldValue={open.before ?? {}} newValue={open.after ?? {}} fields={fields} hideUnchanged={onlyChanged} oldTitle={open.before ? 'Sebelum' : '(belum ada)'} newTitle={open.after ? 'Sesudah' : '(dihapus)'} aria-label="Perbandingan sebelum dan sesudah" />
                </section>
              ) : (
                <Alert type="info" showIcon message="Aktivitas ini tidak mengubah data" description={open.note} />
              )}

              {history.length > 1 && (
                <section aria-label="Riwayat data ini">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                    <HistoryIcon className="size-4" aria-hidden="true" />
                    Riwayat {open.record.id}
                  </h3>
                  <Timeline
                    items={history.map((e) => ({
                      color: e.key === open.key ? 'blue' : 'gray',
                      title: formatDateTime(e.time),
                      content:
                        e.key === open.key ? (
                          <span>
                            <strong>{AUDIT_ACTIONS[e.action].label}</strong> oleh {e.user} <span className="text-ink/65 dark:text-ink-dark/65">(sedang dilihat)</span>
                            <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{summaryOf(e)}</span>
                          </span>
                        ) : (
                          <span>
                            <button type="button" onClick={() => setOpenKey(e.key)} className="cursor-pointer font-medium text-primary hover:underline focus-visible:underline dark:text-primary-light">
                              {AUDIT_ACTIONS[e.action].label}
                            </button>{' '}
                            oleh {e.user}
                            <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{summaryOf(e)}</span>
                          </span>
                        ),
                    }))}
                  />
                </section>
              )}
              <p className="text-xs text-ink/65 dark:text-ink-dark/65">Riwayat tidak bisa diubah atau dihapus. Data per {formatDate(AUDIT_LOG[0].time)}.</p>
            </div>
          )}
        </Drawer>
      </CommonShell>
    </ConfigProvider>
  );
}
