/**
 * title: Pengguna & hak akses
 * title.en: Users & permissions
 * description: Halaman administrasi siap salin dengan dua Tabs. Pengguna: pencarian, filter peran dan status, Table berisi pengguna dengan peran (Tag), departemen, status (aktif, diundang, nonaktif), dan waktu terakhir masuk, serta menu per baris untuk ganti peran, kirim ulang undangan, dan nonaktifkan dengan konfirmasi. Tombol Undang pengguna membuka Modal berisi Form (email wajib, belum terdaftar, dan berformat benar; peran dan departemen wajib). Peran & hak akses: daftar peran di kiri, lalu matriks modul × aksi (lihat, buat, ubah, hapus, setujui) dengan Checkbox; setiap sel bisa diklik penuh, kolom dan baris punya centang semua (indeterminate bila sebagian), aksi selain lihat otomatis mencentang lihat, dan aksi yang tidak berlaku untuk modul itu ditandai strip. Perubahan disimpan per peran dengan Simpan / Batalkan; peran Administrator terkunci. Bingkai aplikasi memakai templates-shared/_shell.jsx dengan menu dari templates-common-shared/_menu.jsx.
 * description.en: A ready-to-copy admin page with two Tabs. Users: search, role and status filters, a Table of users with their role (Tag), department, status (active, invited, inactive) and last sign-in, and a row menu to change the role, resend the invitation, and deactivate with a confirmation. The Invite user button opens a Modal with a Form (email required, not registered yet and well formed; role and department required). Roles & permissions: the roles on the left, then a module × action matrix (view, create, edit, delete, approve) with Checkboxes; every cell is fully clickable, columns and rows have a select-all (indeterminate when partly checked), actions other than view tick view for you, and actions that do not apply to a module show a dash. Changes are saved per role with Save / Discard; the Administrator role is locked. The app frame uses templates-shared/_shell.jsx with the menu from templates-common-shared/_menu.jsx.
 * iframe: 900
 */
import { useMemo, useState } from 'react';
import {
  Alert,
  Avatar,
  Button,
  Card,
  Checkbox,
  ConfigProvider,
  Dropdown,
  EllipsisIcon,
  Form,
  Input,
  LockIcon,
  MailIcon,
  Modal,
  PowerIcon,
  SearchIcon,
  Select,
  ShieldCheckIcon,
  Table,
  Tabs,
  Tag,
  UserCogIcon,
  UserPlusIcon,
  UsersIcon,
  idID,
  initialsOf,
  message,
} from '@/components';
import { CommonShell, COMMON_USER } from '../templates-common-shared/_menu.jsx';
import { ACTIONS, DEPARTMENTS, MODULES, NOW, PERMISSIONS, ROLES, USERS, USER_STATUSES, formatDateTime } from '../templates-common-shared/_data.js';

const roleOf = (key) => ROLES.find((r) => r.key === key);
const roleOptions = ROLES.map((r) => ({ label: r.label, value: r.key }));
const option = (v) => ({ label: v, value: v });
const clone = (perms) => JSON.parse(JSON.stringify(perms));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Rough "time since" text for the last sign-in. */
function since(t) {
  if (!t) return 'Belum pernah';
  const h = Math.round((NOW - t) / 36e5);
  if (h < 1) return 'Baru saja';
  if (h < 24) return `${h} jam lalu`;
  const d = Math.round(h / 24);
  return d < 30 ? `${d} hari lalu` : formatDateTime(t);
}

/** ---------- Users tab ---------- */
function UsersTab({ users, setUsers }) {
  const [search, setSearch] = useState('');
  const [role, setRole] = useState();
  const [status, setStatus] = useState();
  const [inviting, setInviting] = useState(false);
  const [inviteRole, setInviteRole] = useState('purchasing');
  const [changing, setChanging] = useState(null); // user whose role is being changed
  const [inviteForm] = Form.useForm();
  const [roleForm] = Form.useForm();

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => (!role || u.role === role) && (!status || u.status === status) && (!q || u.name.toLowerCase().includes(q) || u.email.includes(q)));
  }, [users, search, role, status]);

  const patch = (key, p) => setUsers((list) => list.map((u) => (u.key === key ? { ...u, ...p } : u)));
  const toggle = (u) => {
    const off = u.status !== 'inactive';
    Modal.confirm({
      title: off ? `Nonaktifkan ${u.name}?` : `Aktifkan lagi ${u.name}?`,
      content: off ? 'Pengguna ini tidak bisa masuk lagi. Data dan riwayat yang dibuatnya tetap tersimpan.' : 'Pengguna ini bisa masuk lagi dengan peran sebelumnya.',
      okText: off ? 'Nonaktifkan' : 'Aktifkan',
      cancelText: 'Batal',
      okButtonDanger: off,
      onOk: () => {
        patch(u.key, { status: off ? 'inactive' : 'active' });
        message.success(off ? `${u.name} dinonaktifkan` : `${u.name} aktif lagi`);
      },
    });
  };

  const columns = [
    {
      title: 'Pengguna',
      dataIndex: 'name',
      width: 260,
      sorter: (a, b) => a.name.localeCompare(b.name),
      render: (name, u) => (
        <span className="flex items-center gap-2">
          <Avatar size="small" variant="gradient">
            {initialsOf(name)}
          </Avatar>
          <span className="min-w-0">
            <span className="block truncate font-medium">
              {name}
              {name === COMMON_USER.name && <span className="font-normal text-ink/65 dark:text-ink-dark/65"> (Anda)</span>}
            </span>
            <span className="block truncate text-xs text-ink/65 dark:text-ink-dark/65">{u.email}</span>
          </span>
        </span>
      ),
    },
    { title: 'Peran', dataIndex: 'role', width: 150, render: (r) => <Tag color={roleOf(r).color}>{roleOf(r).label}</Tag> },
    { title: 'Departemen', dataIndex: 'department', width: 120 },
    { title: 'Status', dataIndex: 'status', width: 110, render: (s) => <Tag variant="dot" color={USER_STATUSES[s].color}>{USER_STATUSES[s].label}</Tag> },
    { title: 'Terakhir masuk', dataIndex: 'lastLogin', width: 140, sorter: (a, b) => (a.lastLogin ?? 0) - (b.lastLogin ?? 0), render: (t) => <span className={t ? '' : 'text-ink/65 dark:text-ink-dark/65'}>{since(t)}</span> },
    {
      title: <span className="sr-only">Aksi</span>,
      key: 'actions',
      width: 56,
      align: 'center',
      render: (_, u) => (
        <Dropdown
          trigger={['click']}
          placement="bottomRight"
          menu={{
            items: [
              { key: 'role', label: 'Ganti peran', icon: <UserCogIcon />, disabled: u.name === COMMON_USER.name },
              { key: 'resend', label: 'Kirim ulang undangan', icon: <MailIcon />, disabled: u.status !== 'invited' },
              { type: 'divider' },
              u.status === 'inactive' ? { key: 'toggle', label: 'Aktifkan lagi', icon: <PowerIcon /> } : { key: 'toggle', label: 'Nonaktifkan', icon: <PowerIcon />, danger: true, disabled: u.name === COMMON_USER.name },
            ],
            onClick: ({ key }) => {
              if (key === 'role') setChanging(u);
              if (key === 'resend') message.success(`Undangan dikirim ulang ke ${u.email}`);
              if (key === 'toggle') toggle(u);
            },
          }}
        >
          <Button type="text" size="small" icon={<EllipsisIcon />} aria-label={`Aksi untuk ${u.name}`} />
        </Dropdown>
      ),
    },
  ];

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Input value={search} onChange={(e) => setSearch(e.target.value)} prefix={<SearchIcon />} allowClear placeholder="Cari nama atau email" aria-label="Cari nama atau email" className="w-full sm:w-64" />
        <Select value={role} onChange={setRole} allowClear placeholder="Semua peran" aria-label="Peran" options={roleOptions} className="w-full sm:w-48" />
        <Select value={status} onChange={setStatus} allowClear placeholder="Semua status" aria-label="Status" options={Object.entries(USER_STATUSES).map(([value, s]) => ({ label: s.label, value }))} className="w-full sm:w-40" />
        <Button
          type="primary"
          icon={<UserPlusIcon />}
          className="sm:ml-auto"
          onClick={() => {
            setInviteRole('purchasing');
            setInviting(true);
          }}
        >
          Undang pengguna
        </Button>
      </div>
      <Table
        className="mt-4"
        rowKey="key"
        dataSource={shown}
        columns={columns}
        pagination={{ pageSize: 8, showTotal: (t) => `${t} pengguna` }}
        scroll={{ x: 'max-content' }}
        size="middle"
        aria-label="Daftar pengguna"
        locale={{ emptyText: 'Tidak ada pengguna yang cocok' }}
      />

      <Modal open={inviting} title="Undang pengguna baru" okText="Kirim undangan" cancelText="Batal" onOk={() => inviteForm.submit()} onCancel={() => setInviting(false)} destroyOnHidden>
        <Form
          form={inviteForm}
          layout="vertical"
          initialValues={{ role: 'purchasing' }}
          onValuesChange={(changed) => 'role' in changed && setInviteRole(changed.role)}
          onFinish={(v) => {
            setUsers((list) => [{ key: `U-${String(list.length + 1).padStart(3, '0')}`, name: v.name.trim(), email: v.email.trim().toLowerCase(), role: v.role, department: v.department, status: 'invited', lastLogin: null }, ...list]);
            setInviting(false);
            message.success(`Undangan dikirim ke ${v.email}`);
          }}
        >
          <Form.Item
            name="email"
            label="Email kantor"
            rules={[
              { required: true, message: 'Email wajib diisi' },
              { type: 'email', message: 'Format email salah' },
              { validator: (_, v) => (v && users.some((u) => u.email === v.trim().toLowerCase()) ? Promise.reject(new Error('Email ini sudah terdaftar')) : Promise.resolve()) },
            ]}
          >
            <Input placeholder="nama@contoh.example" autoComplete="off" />
          </Form.Item>
          <Form.Item name="name" label="Nama lengkap" rules={[{ required: true, whitespace: true, message: 'Nama wajib diisi' }]}>
            <Input />
          </Form.Item>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Form.Item name="role" label="Peran" rules={[{ required: true, message: 'Pilih peran' }]}>
              <Select options={roleOptions} />
            </Form.Item>
            <Form.Item name="department" label="Departemen" rules={[{ required: true, message: 'Pilih departemen' }]}>
              <Select options={DEPARTMENTS.map(option)} placeholder="Pilih departemen" />
            </Form.Item>
          </div>
          {roleOf(inviteRole) && <Alert type="info" showIcon message={`${roleOf(inviteRole).label}: ${roleOf(inviteRole).description}`} description="Tautan undangan berlaku 7 hari." />}
        </Form>
      </Modal>

      <Modal open={!!changing} title={`Ganti peran ${changing?.name ?? ''}`} okText="Simpan" cancelText="Batal" onOk={() => roleForm.submit()} onCancel={() => setChanging(null)} destroyOnHidden>
        {changing && (
          <Form
            form={roleForm}
            layout="vertical"
            initialValues={{ role: changing.role }}
            onFinish={(v) => {
              patch(changing.key, { role: v.role });
              message.success(`${changing.name} sekarang ${roleOf(v.role).label}`);
              setChanging(null);
            }}
          >
            <Form.Item name="role" label="Peran baru" extra="Hak akses berubah saat pengguna membuka halaman berikutnya." rules={[{ required: true, message: 'Pilih peran' }]}>
              <Select options={roleOptions} />
            </Form.Item>
          </Form>
        )}
      </Modal>
    </>
  );
}

/** One matrix cell: the checkbox label fills the whole cell, so the hover and click area is the cell. */
function CheckCell({ checked, indeterminate, disabled, onChange, label }) {
  return (
    <Checkbox
      className={`flex h-full min-h-11 w-full justify-center px-3 py-2 ${disabled ? '' : 'hover:bg-primary/[0.06] dark:hover:bg-primary/15'}`}
      checked={checked}
      indeterminate={indeterminate}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
      aria-label={label}
    />
  );
}

/** ---------- Roles & permissions tab ---------- */
function RolesTab({ users }) {
  const [saved, setSaved] = useState(() => clone(PERMISSIONS));
  const [draft, setDraft] = useState(() => clone(PERMISSIONS));
  const [roleKey, setRoleKey] = useState('purchasing');
  const role = roleOf(roleKey);
  const perms = draft[roleKey];
  const locked = !!role.locked;
  const dirty = !same(perms, saved[roleKey]);
  const changes = MODULES.reduce((n, m) => n + ACTIONS.filter((a) => perms[m.key].includes(a.key) !== saved[roleKey][m.key].includes(a.key)).length, 0);

  /** Set one action of one module, keeping "view" consistent with the rest. */
  const setAction = (list, mod, action, on) => {
    let next = on ? [...new Set([...list, action])] : list.filter((a) => a !== action);
    if (on && action !== 'view') next = [...new Set([...next, 'view'])];
    if (!on && action === 'view') next = [];
    return mod.actions.filter((a) => next.includes(a));
  };
  const update = (fn) => setDraft((d) => ({ ...d, [roleKey]: fn(d[roleKey]) }));
  const setCell = (mod, action, on) => update((p) => ({ ...p, [mod.key]: setAction(p[mod.key], mod, action, on) }));
  const setRow = (mod, on) => update((p) => ({ ...p, [mod.key]: on ? [...mod.actions] : [] }));
  const setColumn = (action, on) => update((p) => Object.fromEntries(MODULES.map((m) => [m.key, m.actions.includes(action) ? setAction(p[m.key], m, action, on) : p[m.key]])));

  const columnState = (action) => {
    const mods = MODULES.filter((m) => m.actions.includes(action));
    const n = mods.filter((m) => perms[m.key].includes(action)).length;
    return { checked: n === mods.length, indeterminate: n > 0 && n < mods.length };
  };

  const columns = [
    { title: 'Modul', dataIndex: 'label', width: 180, fixed: 'left', render: (v) => <span className="font-medium">{v}</span> },
    ...ACTIONS.map((a) => {
      const s = columnState(a.key);
      return {
        title: (
          <span className="flex flex-col items-center gap-1">
            <span>{a.label}</span>
            <Checkbox checked={s.checked} indeterminate={s.indeterminate} disabled={locked} onChange={(e) => setColumn(a.key, e.target.checked)} aria-label={`${a.label}: semua modul`} />
          </span>
        ),
        key: a.key,
        width: 78,
        align: 'center',
        onCell: () => ({ className: 'p-0' }),
        render: (_, m) =>
          m.actions.includes(a.key) ? (
            <CheckCell checked={perms[m.key].includes(a.key)} disabled={locked} onChange={(on) => setCell(m, a.key, on)} label={`${m.label}: ${a.label}`} />
          ) : (
            <span className="block text-ink/65 dark:text-ink-dark/65" title="Tidak berlaku untuk modul ini">
              <span aria-hidden="true">–</span>
              <span className="sr-only">Tidak berlaku</span>
            </span>
          ),
      };
    }),
    {
      title: 'Semua',
      key: 'all',
      width: 78,
      align: 'center',
      onCell: () => ({ className: 'p-0' }),
      render: (_, m) => {
        const n = perms[m.key].length;
        return <CheckCell checked={n === m.actions.length} indeterminate={n > 0 && n < m.actions.length} disabled={locked} onChange={(on) => setRow(m, on)} label={`${m.label}: semua aksi`} />;
      },
    },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-[200px_minmax(0,1fr)]">
      <nav aria-label="Peran" className="grid content-start gap-1">
        {ROLES.map((r) => {
          const count = users.filter((u) => u.role === r.key && u.status !== 'inactive').length;
          const unsaved = !same(draft[r.key], saved[r.key]);
          const active = r.key === roleKey;
          return (
            <button
              key={r.key}
              type="button"
              aria-current={active ? 'true' : undefined}
              onClick={() => setRoleKey(r.key)}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 text-left text-sm transition-colors ${active ? 'border-primary/40 bg-primary/[0.07] dark:bg-primary/15' : 'border-transparent hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'}`}
            >
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 font-medium">
                  {r.label}
                  {r.locked && <LockIcon className="size-3.5 text-ink/65 dark:text-ink-dark/65" aria-label="terkunci" />}
                  {unsaved && <span className="size-2 rounded-full bg-warning" title="Belum disimpan" aria-label="belum disimpan" />}
                </span>
                <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{count} pengguna</span>
              </span>
            </button>
          );
        })}
      </nav>

      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap items-start gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <ShieldCheckIcon className="size-4" aria-hidden="true" />
              {role.label}
            </h2>
            <p className="text-sm text-ink/65 dark:text-ink-dark/65">{role.description}</p>
          </div>
          {!locked && (
            <span className="flex flex-wrap items-center gap-2">
              {dirty && <span className="text-sm text-ink/75 dark:text-ink-dark/75">{changes} perubahan belum disimpan</span>}
              <Button disabled={!dirty} onClick={() => setDraft((d) => ({ ...d, [roleKey]: clone(saved[roleKey]) }))}>
                Batalkan
              </Button>
              <Button
                type="primary"
                disabled={!dirty}
                onClick={() => {
                  setSaved((s) => ({ ...s, [roleKey]: clone(perms) }));
                  message.success(`Hak akses ${role.label} disimpan`);
                }}
              >
                Simpan
              </Button>
            </span>
          )}
        </div>
        {locked && <Alert className="mb-3" type="warning" showIcon message="Peran Administrator selalu punya semua akses dan tidak bisa diubah, agar selalu ada orang yang bisa mengatur pengguna." />}
        <Table rowKey="key" dataSource={MODULES} columns={columns} pagination={false} bordered size="small" scroll={{ x: 'max-content' }} aria-label={`Hak akses ${role.label}`} />
        <p className="mt-2 text-xs text-ink/65 dark:text-ink-dark/65">Mencentang buat, ubah, hapus, atau setujui ikut mencentang lihat. Menghapus centang lihat menghapus semua aksi modul itu. Strip berarti aksi itu tidak ada di modul tersebut.</p>
      </div>
    </div>
  );
}

export default function Demo() {
  const [users, setUsers] = useState(USERS);
  return (
    <ConfigProvider locale={idID}>
      <CommonShell active="users" title="Pengguna & hak akses" breadcrumb={[{ title: 'Administrasi', href: '#' }, { title: 'Pengguna & hak akses' }]}>
        <Card>
          <Tabs
            defaultActiveKey="users"
            items={[
              {
                key: 'users',
                label: (
                  <span className="flex items-center gap-2">
                    <UsersIcon className="size-4" />
                    Pengguna
                  </span>
                ),
                children: <UsersTab users={users} setUsers={setUsers} />,
              },
              {
                key: 'roles',
                label: (
                  <span className="flex items-center gap-2">
                    <ShieldCheckIcon className="size-4" />
                    Peran & hak akses
                  </span>
                ),
                children: <RolesTab users={users} />,
              },
            ]}
          />
        </Card>
      </CommonShell>
    </ConfigProvider>
  );
}
