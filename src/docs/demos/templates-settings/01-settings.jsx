/**
 * title: Pengaturan
 * title.en: Settings
 * description: Halaman pengaturan siap salin: Tabs di samping (atas di layar sempit) untuk profil, notifikasi, aturan approval, dan keamanan. Tiap tab satu Form dengan tombol Simpan yang aktif hanya bila ada perubahan; notifikasi memakai baris berisi Switch yang seluruh barisnya bisa diklik; aturan approval memakai InputNumber berformat Rupiah dan Select.
 * description.en: A ready-to-copy settings page: side Tabs (on top on narrow screens) for profile, notifications, approval rules, and security. Each tab is one Form whose Save button turns on only after a change; notifications use rows with a Switch where the whole row is clickable; approval rules use a currency InputNumber and Select.
 * iframe: 820
 */
import { useState } from 'react';
import { Avatar, BellIcon, Button, Card, Col, Form, Input, InputNumber, KeyRoundIcon, Row, Select, ShieldCheckIcon, Switch, Tabs, UserIcon, initialsOf, message } from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { DEPARTMENTS } from '../templates-shared/_data.js';

/** A Form with a Save button that only turns on once something changed. */
function SettingsForm({ initialValues, children, onSave }) {
  const [form] = Form.useForm();
  const [dirty, setDirty] = useState(false);
  return (
    <Form
      form={form}
      layout="vertical"
      initialValues={initialValues}
      onValuesChange={() => setDirty(true)}
      onFinish={(values) => {
        onSave?.(values);
        setDirty(false);
        message.success('Pengaturan disimpan');
      }}
    >
      {children}
      <div className="mt-2 flex gap-2 border-t border-line pt-4 dark:border-line-dark">
        <Button type="primary" htmlType="submit" disabled={!dirty}>
          Simpan
        </Button>
        <Button
          disabled={!dirty}
          onClick={() => {
            form.resetFields();
            setDirty(false);
          }}
        >
          Batalkan perubahan
        </Button>
      </div>
    </Form>
  );
}

/** A setting row: text on the left, the switch on the right; the whole row toggles it. */
function ToggleRow({ name, title, description }) {
  return (
    <Form.Item name={name} valuePropName="checked" noStyle>
      <ToggleLine title={title} description={description} />
    </Form.Item>
  );
}

function ToggleLine({ title, description, checked, onChange }) {
  const id = `setting-${title.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <label htmlFor={id} className="flex cursor-pointer items-center gap-4 border-b border-line py-3 last:border-b-0 hover:bg-black/[0.02] dark:border-line-dark dark:hover:bg-white/[0.03]">
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{description}</span>
      </span>
      <Switch id={id} checked={checked} onChange={onChange} />
    </label>
  );
}


export default function Demo() {
  const tabs = [
    {
      key: 'profile',
      label: (
        <span className="flex items-center gap-2">
          <UserIcon className="size-4" />
          Profil
        </span>
      ),
      children: (
        <SettingsForm initialValues={{ name: 'Rina Kartika', email: 'rina.kartika@contoh.co.id', phone: '0812 3456 7890', department: 'Keuangan', title: 'Manajer Purchasing' }}>
          <div className="mb-5 flex items-center gap-4">
            <Avatar size={56} variant="gradient">
              {initialsOf('Rina Kartika')}
            </Avatar>
            <div>
              <p className="font-medium">Rina Kartika</p>
              <p className="text-sm text-ink/65 dark:text-ink-dark/65">Foto profil mengikuti akun perusahaan</p>
            </div>
          </div>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="name" label="Nama lengkap" rules={[{ required: true, message: 'Nama wajib diisi' }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="email" label="Email" rules={[{ required: true, message: 'Email wajib diisi' }, { type: 'email', message: 'Format email salah' }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="phone" label="Nomor HP">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="department" label="Departemen">
                <Select options={DEPARTMENTS.map((d) => ({ label: d, value: d }))} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="title" label="Jabatan">
                <Input />
              </Form.Item>
            </Col>
          </Row>
        </SettingsForm>
      ),
    },
    {
      key: 'notifications',
      label: (
        <span className="flex items-center gap-2">
          <BellIcon className="size-4" />
          Notifikasi
        </span>
      ),
      children: (
        <SettingsForm initialValues={{ newRequest: true, slaWarning: true, mention: true, weekly: false, email: true }}>
          <div className="mb-4">
            <ToggleRow name="newRequest" title="PR baru menunggu saya" description="Saat ada PR yang perlu Anda setujui" />
            <ToggleRow name="slaWarning" title="Peringatan SLA" description="Saat PR mendekati batas waktu approval" />
            <ToggleRow name="mention" title="Disebut di diskusi" description="Saat seseorang menulis @nama Anda" />
            <ToggleRow name="weekly" title="Ringkasan mingguan" description="Rekap PR dan PO setiap Senin pagi" />
            <ToggleRow name="email" title="Kirim juga lewat email" description="Selain notifikasi di aplikasi" />
          </div>
        </SettingsForm>
      ),
    },
    {
      key: 'approval',
      label: (
        <span className="flex items-center gap-2">
          <ShieldCheckIcon className="size-4" />
          Aturan approval
        </span>
      ),
      children: (
        <SettingsForm initialValues={{ directorLimit: 50000000, slaHours: 48, delegate: undefined, autoRemind: 24 }}>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="directorLimit" label="Perlu direktur di atas" extra="PR dengan nilai di atas ini masuk ke direktur keuangan" rules={[{ required: true, message: 'Isi batas nilai' }]}>
                <InputNumber min={0} step={1000000} controls={false} prefix="Rp" className="w-full" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="slaHours" label="Batas waktu approval (jam)" rules={[{ required: true, message: 'Isi batas waktu' }]}>
                <InputNumber min={1} max={240} className="w-full" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="autoRemind" label="Kirim pengingat setelah">
                <Select
                  options={[
                    { label: '12 jam', value: 12 },
                    { label: '24 jam', value: 24 },
                    { label: '36 jam', value: 36 },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="delegate" label="Delegasi saat cuti" extra="Approval Anda dialihkan ke orang ini selama cuti">
                <Select allowClear placeholder="Tidak ada" options={['Sari Dewi', 'Agus Salim', 'Andi Pratama'].map((n) => ({ label: n, value: n }))} />
              </Form.Item>
            </Col>
          </Row>
        </SettingsForm>
      ),
    },
    {
      key: 'security',
      label: (
        <span className="flex items-center gap-2">
          <KeyRoundIcon className="size-4" />
          Keamanan
        </span>
      ),
      children: (
        <SettingsForm initialValues={{}}>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="current" label="Kata sandi saat ini" rules={[{ required: true, message: 'Isi kata sandi saat ini' }]}>
                <Input.Password autoComplete="current-password" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="next" label="Kata sandi baru" rules={[{ required: true, message: 'Isi kata sandi baru' }, { min: 8, message: 'Minimal 8 karakter' }]}>
                <Input.Password autoComplete="new-password" />
              </Form.Item>
            </Col>
          </Row>
        </SettingsForm>
      ),
    },
  ];

  return (
    <Shell active="settings" title="Pengaturan" breadcrumb={[{ title: 'Pengaturan' }]}>
      <Card>
        <Tabs tabPosition="left" items={tabs} defaultActiveKey="profile" />
      </Card>
    </Shell>
  );
}
