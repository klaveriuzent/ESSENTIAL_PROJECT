/**
 * title: Di dalam Form dengan validasi
 * title.en: Inside a Form with validation
 * description: TimePicker dan RangePicker bekerja di Form.Item seperti field lain: label menamai field, rules memeriksa nilainya, dan field yang salah ditandai merah. Aturan berbentuk fungsi ({ getFieldValue }) => rule bisa membandingkan dua field, misalnya jam pulang harus setelah jam masuk. Klik Simpan tanpa mengisi untuk melihat pesannya.
 * description.en: TimePicker and RangePicker work in Form.Item like other fields: the label names the field, rules check the value, and invalid fields turn red. A rule function ({ getFieldValue }) => rule can compare two fields, e.g. the end of the shift must be after its start. Click Save without filling anything to see the messages.
 */
import { useState } from 'react';
import { Button, Form, Input, TimePicker } from '@/components';

const afterStart = ({ getFieldValue }) => ({
  validator: (_, value) => {
    const start = getFieldValue('start');
    return !value || !start || value > start ? Promise.resolve() : Promise.reject(new Error('Jam pulang harus setelah jam masuk'));
  },
});

const fullRange = {
  validator: (_, value) => (!value || (value[0] && value[1]) ? Promise.resolve() : Promise.reject(new Error('Isi jam mulai dan jam selesai'))),
};

export default function Demo() {
  const [form] = Form.useForm();
  const [result, setResult] = useState(null);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_240px]">
      <Form form={form} layout="vertical" onFinish={(values) => setResult(values)} onFinishFailed={({ errorFields }) => setResult({ errors: errorFields.map((f) => f.name) })}>
        <Form.Item name="team" label="Nama tim" rules={[{ required: true, message: 'Isi nama tim' }]}>
          <Input placeholder="mis. Tim Layanan Pelanggan" />
        </Form.Item>
        <div className="grid gap-x-4 sm:grid-cols-2">
          <Form.Item name="start" label="Jam masuk" rules={[{ required: true, message: 'Pilih jam masuk' }]}>
            <TimePicker minuteStep={15} min="06:00" max="12:00" />
          </Form.Item>
          <Form.Item name="end" label="Jam pulang" rules={[{ required: true, message: 'Pilih jam pulang' }, afterStart]}>
            <TimePicker minuteStep={15} min="12:00" max="22:00" />
          </Form.Item>
        </div>
        <Form.Item
          name="briefing"
          label="Jadwal briefing"
          extra="Sebelum shift dimulai, kelipatan 5 menit."
          rules={[{ required: true, message: 'Pilih jadwal briefing' }, fullRange]}
        >
          <TimePicker.RangePicker minuteStep={5} />
        </Form.Item>
        <Form.Item>
          <div className="flex gap-2">
            <Button type="primary" htmlType="submit">
              Simpan
            </Button>
            <Button htmlType="reset" onClick={() => setResult(null)}>
              Reset
            </Button>
          </div>
        </Form.Item>
      </Form>
      <pre className="h-fit overflow-auto rounded-md bg-page p-3 text-xs dark:bg-page-dark">{result ? JSON.stringify(result, null, 2) : 'Klik Simpan untuk melihat nilai di sini.'}</pre>
    </div>
  );
}
