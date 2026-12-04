/**
 * title: Form pengajuan cuti
 * title.en: Leave request form
 * description: Halaman karyawan siap salin: jenis cuti, rentang tanggal (DatePicker.RangePicker) dengan hitungan hari kerja yang melewati akhir pekan dan hari libur, saldo cuti tahunan yang berubah langsung (Statistic + Progress), delegasi (Select dengan pencarian), alasan, dan surat dokter (Upload.Dragger) yang hanya muncul untuk cuti sakit. Kolom kanan menunjukkan siapa yang akan menyetujui: resolveApprovalMatrix memilih rantai approval dari jenis cuti dan jumlah hari, lalu ApprovalFlow menampilkannya. Ajukan memvalidasi (saldo cukup, batas hari per jenis, lampiran wajib) sebelum mengirim.
 * description.en: A ready-to-copy employee page: leave type, date range (DatePicker.RangePicker) with a working-day count that skips weekends and holidays, the annual leave balance updating live (Statistic + Progress), a delegate (searchable Select), the reason, and a doctor's note (Upload.Dragger) that only shows for sick leave. The right column shows who will approve: resolveApprovalMatrix picks the approval chain from the leave type and number of days, and ApprovalFlow shows it. Submit validates (enough balance, the day limit per type, required attachment) before sending.
 * iframe: 960
 */
import { useMemo, useState } from 'react';
import { CalendarCheck, Save, Send } from 'lucide-react';
import { Alert, ApprovalFlow, Button, Card, Col, DatePicker, Empty, Form, Input, Progress, Row, Select, Statistic, Tag, Upload, message, resolveApprovalMatrix } from '@/components';
import { HR_EMPLOYEE, HrShell } from '../templates-hr-shared/_menu.jsx';
import { ANNUAL_QUOTA, EMPLOYEES, HOLIDAYS, LEAVE_MATRIX, LEAVE_TYPES, LEAVE_TYPE_OPTIONS, TODAY, addDays, datesBetween, employeeOf, formatRange, isWorkingDay, workingDays } from '../templates-hr-shared/_data.js';

const ME = employeeOf(HR_EMPLOYEE.name);
const BALANCE = ANNUAL_QUOTA - ME.used;
const DELEGATES = EMPLOYEES.filter((e) => e.name !== ME.name).map((e) => ({ label: `${e.name} · ${e.department}`, value: e.name }));
const INITIAL = { type: 'Tahunan', range: [addDays(TODAY, 10), addDays(TODAY, 12)] };

/** Sick leave can be filed up to 7 days afterwards; other types from today. */
const minDate = (type) => (type === 'Sakit' ? addDays(TODAY, -7) : TODAY);

export default function Demo() {
  const [form] = Form.useForm();
  const [values, setValues] = useState(INITIAL);
  const [sent, setSent] = useState(null);

  const type = values.type;
  const rule = LEAVE_TYPES[type] ?? {};
  const [start, end] = values.range ?? [];
  const days = workingDays(start, end);
  const after = rule.balance ? BALANCE - days : BALANCE;
  const offDays = start && end ? datesBetween(start, end).filter((d) => !isWorkingDay(d)) : [];
  const holidays = offDays.filter((d) => HOLIDAYS[d]);
  const needsNote = type === 'Sakit' && days > 1;

  const approvers = useMemo(
    () =>
      days
        ? resolveApprovalMatrix(LEAVE_MATRIX, { type, amount: days }, { anyJoin: ' atau ' }).map((it) => ({
            ...it,
            status: 'waiting',
            approver: { ...it.approver, description: it.mode === 'any' ? 'cukup salah satu' : it.approver.description },
          }))
        : [],
    [type, days]
  );

  const rangeRule = {
    validator: (_, range) => {
      const [s, e] = range ?? [];
      if (!s || !e) return Promise.reject(new Error('Pilih tanggal mulai dan selesai'));
      const n = workingDays(s, e);
      const t = form.getFieldValue('type');
      if (!n) return Promise.reject(new Error('Rentang ini hanya berisi akhir pekan atau hari libur'));
      if (LEAVE_TYPES[t]?.balance && n > BALANCE) return Promise.reject(new Error(`Melebihi saldo cuti: ${n} hari diajukan, sisa ${BALANCE} hari`));
      if (LEAVE_TYPES[t]?.max && n > LEAVE_TYPES[t].max) return Promise.reject(new Error(`Cuti ${t.toLowerCase()} paling lama ${LEAVE_TYPES[t].max} hari kerja`));
      return Promise.resolve();
    },
  };

  const submit = (v) => {
    setSent({ ...v, days });
    message.success('Pengajuan cuti terkirim');
    form.resetFields();
    setValues(INITIAL);
    window.scrollTo({ top: 0 });
  };

  return (
    <HrShell active="leave-new" title="Ajukan cuti" user={HR_EMPLOYEE} breadcrumb={[{ title: 'Cuti', href: '#' }, { title: 'Ajukan cuti' }]}>
      {sent && (
        <Alert
          type="success"
          showIcon
          className="mb-4"
          message={`Cuti ${sent.type.toLowerCase()} ${formatRange(sent.range[0], sent.range[1])} diajukan`}
          description={`${sent.days} hari kerja · menunggu persetujuan atasan langsung. Delegasi: ${sent.delegate}.`}
          closable
          onClose={() => setSent(null)}
        />
      )}

      <Form
        form={form}
        layout="vertical"
        requiredMark
        initialValues={INITIAL}
        onValuesChange={(changed, all) => {
          setValues(all);
          // the date rules depend on the type
          if ('type' in changed && all.range) form.validateFields(['range']).catch(() => {});
        }}
        onFinish={submit}
        onFinishFailed={() => message.error('Periksa isian yang ditandai merah')}
      >
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={15}>
            <Card title="Detail cuti" className="mb-4">
              <Row gutter={16}>
                <Col xs={24} md={12}>
                  <Form.Item name="type" label="Jenis cuti" rules={[{ required: true, message: 'Pilih jenis cuti' }]} extra={rule.note}>
                    <Select options={LEAVE_TYPE_OPTIONS} placeholder="Pilih jenis cuti" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="range" label="Tanggal cuti" rules={[rangeRule]} extra={days ? `${days} hari kerja${offDays.length ? `, ${offDays.length} hari libur / akhir pekan tidak dihitung` : ''}` : 'Akhir pekan dan hari libur tidak dihitung'}>
                    <DatePicker.RangePicker min={minDate(type)} placeholder={['Mulai', 'Selesai']} className="w-full" />
                  </Form.Item>
                </Col>
                {holidays.length > 0 && (
                  <Col span={24}>
                    <Alert type="info" showIcon className="mb-5" message={`Hari libur dalam rentang: ${holidays.map((d) => `${HOLIDAYS[d]} (${formatRange(d, d)})`).join(', ')}`} />
                  </Col>
                )}
                <Col xs={24} md={12}>
                  <Form.Item name="delegate" label="Delegasi tugas" rules={[{ required: true, message: 'Pilih rekan yang menggantikan' }]} extra="Rekan yang menangani pekerjaan Anda selama cuti">
                    <Select showSearch options={DELEGATES} placeholder="Cari nama rekan" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="contact" label="Kontak selama cuti" rules={[{ pattern: /^[0-9+\- ]{8,16}$/, message: 'Nomor telepon 8-16 digit' }]}>
                    <Input inputMode="tel" placeholder="mis. 0812 3456 7890" />
                  </Form.Item>
                </Col>
                <Col span={24}>
                  <Form.Item name="reason" label="Alasan" rules={[{ required: true, message: 'Tulis alasan cuti' }, { min: 10, message: 'Minimal 10 karakter' }]}>
                    <Input.TextArea rows={3} maxLength={300} showCount placeholder="mis. Acara keluarga di luar kota" />
                  </Form.Item>
                </Col>
              </Row>
            </Card>

            {type === 'Sakit' && (
              <Card title="Surat dokter" className="mb-4">
                <Form.Item
                  name="files"
                  label="Lampiran"
                  valuePropName="fileList"
                  getValueFromEvent={(e) => e.fileList}
                  rules={needsNote ? [{ required: true, message: 'Surat dokter wajib untuk cuti sakit lebih dari 1 hari' }] : []}
                  extra="Foto atau PDF surat keterangan dokter, maks. 2 file."
                >
                  <Upload.Dragger beforeUpload={() => false} multiple maxCount={2} accept=".pdf,image/*">
                    <p className="text-sm font-medium">Tarik file ke sini atau klik untuk memilih</p>
                    <p className="mt-1 text-xs text-ink/65 dark:text-ink-dark/65">{needsNote ? 'Wajib untuk cuti sakit lebih dari 1 hari kerja' : 'Opsional untuk cuti sakit 1 hari'}</p>
                  </Upload.Dragger>
                </Form.Item>
              </Card>
            )}
          </Col>

          <Col xs={24} lg={9}>
            <Card title="Saldo cuti tahunan" className="mb-4">
              <Statistic variant="tile" icon={<CalendarCheck />} color={after < 0 ? 'danger' : 'primary'} title="Sisa setelah pengajuan ini" value={after} suffix="hari" />
              <Progress percent={Math.max(0, (after / ANNUAL_QUOTA) * 100)} showInfo={false} size="small" status={after < 0 ? 'exception' : 'normal'} className="mt-4" aria-label={`Sisa saldo ${after} dari ${ANNUAL_QUOTA} hari`} />
              <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-md bg-black/[0.04] px-2 py-1.5 dark:bg-white/[0.06]">
                  <dt className="text-ink/65 dark:text-ink-dark/65">Jatah 2026</dt>
                  <dd className="text-sm font-semibold tabular-nums">{ANNUAL_QUOTA}</dd>
                </div>
                <div className="rounded-md bg-black/[0.04] px-2 py-1.5 dark:bg-white/[0.06]">
                  <dt className="text-ink/65 dark:text-ink-dark/65">Terpakai</dt>
                  <dd className="text-sm font-semibold tabular-nums">{ME.used}</dd>
                </div>
                <div className="rounded-md bg-black/[0.04] px-2 py-1.5 dark:bg-white/[0.06]">
                  <dt className="text-ink/65 dark:text-ink-dark/65">Diajukan</dt>
                  <dd className="text-sm font-semibold tabular-nums">{rule.balance ? days : 0}</dd>
                </div>
              </dl>
              {!rule.balance && type && <p className="mt-3 text-xs text-ink/65 dark:text-ink-dark/65">Cuti {type.toLowerCase()} tidak memotong saldo tahunan.</p>}
            </Card>

            <Card title="Yang akan menyetujui" extra={days ? <Tag color="processing">{days} hari kerja</Tag> : null}>
              {approvers.length ? <ApprovalFlow items={approvers} locale={{ waiting: 'Belum' }} /> : <Empty description="Pilih jenis dan tanggal cuti dulu" />}
            </Card>
          </Col>
        </Row>

        {/* action bar stuck to the bottom of the window while the form scrolls */}
        <div className="sticky bottom-0 z-10 -mx-4 mt-4 flex flex-wrap items-center gap-3 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur dark:border-line-dark dark:bg-surface-dark/95">
          <span className="text-sm text-ink/65 dark:text-ink-dark/65">
            {start && end ? formatRange(start, end) : 'Belum ada tanggal'}
            <strong className="ml-2 text-base text-ink tabular-nums dark:text-ink-dark">{days} hari kerja</strong>
          </span>
          <span className="ml-auto flex flex-wrap gap-2">
            <Button
              onClick={() => {
                form.resetFields();
                setValues(INITIAL);
              }}
            >
              Batal
            </Button>
            <Button icon={<Save />} onClick={() => message.success('Draf disimpan')}>
              Simpan draf
            </Button>
            <Button type="primary" htmlType="submit" icon={<Send />}>
              Ajukan
            </Button>
          </span>
        </div>
      </Form>
    </HrShell>
  );
}
