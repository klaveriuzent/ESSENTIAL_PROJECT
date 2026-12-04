/**
 * title: Form Purchase Request
 * title.en: Purchase request form
 * description: Halaman form siap salin: isian dikelompokkan per Card (informasi umum, barang, lampiran), validasi bawaan Form (wajib isi, minimal satu barang lengkap), lampiran lewat Upload.Dragger tanpa server (beforeUpload mengembalikan false), dan bilah aksi yang menempel di bawah layar dengan total PR. Simpan draf tidak memvalidasi; Ajukan memvalidasi lalu menggulir ke isian pertama yang salah.
 * description.en: A ready-to-copy form page: fields grouped in Cards (general, items, attachments), built-in Form validation (required fields, at least one complete item line), attachments through Upload.Dragger without a server (beforeUpload returns false), and an action bar stuck to the bottom of the screen with the request total. Save draft skips validation; Submit validates and scrolls to the first wrong field.
 * iframe: 900
 */
import { useState } from 'react';
import { Save, Send } from 'lucide-react';
import { Alert, Button, Card, Col, DatePicker, Form, Input, LineItems, Radio, Row, Select, Upload, message } from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { DEPARTMENTS, NOW, rupiah } from '../templates-shared/_data.js';

const TODAY = new Date(NOW).toISOString().slice(0, 10);
const COST_CENTERS = ['CC-101-10 · Produksi Line 1', 'CC-101-20 · Produksi Line 2', 'CC-201-00 · Gudang Pusat', 'CC-301-00 · IT', 'CC-401-00 · Keuangan'].map((c) => ({ label: c, value: c.slice(0, 9) }));
const ITEMS = ['Kabel HDMI 5 m', 'Stop kontak 6 lubang', 'Cat dinding 20 L', 'Kertas A4 80 gsm', 'Toner printer', 'Helm safety', 'Sarung tangan kerja'].map((v) => ({ label: v, value: v }));

/** At least one line, and every line has an item, a quantity and a price. */
const linesRule = {
  validator: (_, lines) => {
    const list = lines ?? [];
    if (!list.length) return Promise.reject(new Error('Tambahkan minimal satu barang'));
    if (list.some((l) => !l.item || !(l.qty > 0) || !(l.price > 0))) return Promise.reject(new Error('Setiap baris perlu barang, qty, dan harga'));
    return Promise.resolve();
  },
};

export default function Demo() {
  const [form] = Form.useForm();
  const [total, setTotal] = useState(0);
  const [sent, setSent] = useState(null);

  const saveDraft = () => message.success('Draf disimpan');
  const submit = (values) => {
    setSent(values);
    message.success('PR diajukan untuk approval');
    window.scrollTo({ top: 0 });
  };

  return (
    <Shell active="pr-new" title="Buat Purchase Request" breadcrumb={[{ title: 'Purchase Request', href: '#' }, { title: 'Buat PR' }]}>
      {sent && <Alert type="success" showIcon className="mb-4" message={`"${sent.title}" diajukan`} description={`Total ${rupiah(total)} · menunggu persetujuan kepala departemen.`} closable onClose={() => setSent(null)} />}

      <Form
        form={form}
        layout="vertical"
        requiredMark
        initialValues={{ priority: 'Normal', lines: [{ key: 1, qty: 1, unit: 'Pcs' }] }}
        onFinish={submit}
        onFinishFailed={() => message.error('Periksa isian yang ditandai merah')}
      >
        <Card title="Informasi umum" className="mb-4">
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="title" label="Judul permintaan" rules={[{ required: true, message: 'Judul wajib diisi' }, { min: 5, message: 'Minimal 5 karakter' }]}>
                <Input placeholder="mis. Renovasi ringan ruang rapat lantai 3" maxLength={80} showCount />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="department" label="Departemen" rules={[{ required: true, message: 'Pilih departemen' }]}>
                <Select placeholder="Pilih departemen" options={DEPARTMENTS.map((d) => ({ label: d, value: d }))} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="costCenter" label="Cost center" rules={[{ required: true, message: 'Pilih cost center' }]}>
                <Select placeholder="Pilih cost center" showSearch options={COST_CENTERS} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="needBy" label="Dibutuhkan tanggal" rules={[{ required: true, message: 'Isi tanggal kebutuhan' }]}>
                <DatePicker min={TODAY} placeholder="Pilih tanggal" className="w-full" />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item name="priority" label="Prioritas">
                <Radio.Group optionType="button" options={['Rendah', 'Normal', 'Tinggi', 'Mendesak']} />
              </Form.Item>
            </Col>
          </Row>
        </Card>

        <Card title="Barang" className="mb-4">
          <Form.Item name="lines" rules={[linesRule]} wrapperCol={{ span: 24 }}>
            <LineItems itemOptions={ITEMS} units={['Pcs', 'Pail', 'Lot', 'Rim', 'Pasang']} taxRate={0.11} taxLabel="PPN 11%" onTotalsChange={(t) => setTotal(t.total)} />
          </Form.Item>
        </Card>

        <Card title="Lampiran & catatan" className="mb-4">
          <Form.Item name="files" label="Lampiran" valuePropName="fileList" getValueFromEvent={(e) => e.fileList} extra="Penawaran vendor, foto barang, atau spesifikasi. PDF, gambar, atau Excel, maks. 5 file.">
            <Upload.Dragger beforeUpload={() => false} multiple maxCount={5} accept=".pdf,.xlsx,.xls,image/*">
              <p className="text-sm font-medium">Tarik file ke sini atau klik untuk memilih</p>
              <p className="mt-1 text-xs text-ink/65 dark:text-ink-dark/65">File disimpan bersama PR saat diajukan</p>
            </Upload.Dragger>
          </Form.Item>
          <Form.Item name="note" label="Catatan untuk approver">
            <Input.TextArea rows={3} maxLength={500} showCount placeholder="Alasan kebutuhan, vendor yang disarankan, dan lainnya" />
          </Form.Item>
        </Card>

        {/* action bar stuck to the bottom of the window while the form scrolls */}
        <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur dark:border-line-dark dark:bg-surface-dark/95">
          <span className="text-sm text-ink/65 dark:text-ink-dark/65">
            Total PR <strong className="ml-1 text-base text-ink tabular-nums dark:text-ink-dark">{rupiah(total)}</strong>
          </span>
          <span className="ml-auto flex flex-wrap gap-2">
            <Button onClick={() => form.resetFields()}>Batal</Button>
            <Button icon={<Save />} onClick={saveDraft}>
              Simpan draf
            </Button>
            <Button type="primary" htmlType="submit" icon={<Send />}>
              Ajukan
            </Button>
          </span>
        </div>
      </Form>
    </Shell>
  );
}
