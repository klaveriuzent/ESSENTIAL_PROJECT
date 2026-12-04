/**
 * title: Di dalam Form
 * title.en: Inside a Form
 * description: Di dalam Form.Item, Slider menerima value dan onChange dari form seperti field lain, dan ikut nonaktif bila Form disabled. Aturan validasi min/max bisa dipakai untuk nilainya.
 * description.en: Inside Form.Item, Slider takes value and onChange from the form like any other field, and is disabled along with a disabled Form. min/max validation rules work on its value.
 */
import { useState } from 'react';
import { Button, Form, Slider } from '@/components';

export default function Demo() {
  const [form] = Form.useForm();
  const [result, setResult] = useState(null);

  return (
    <div className="max-w-md">
      <Form form={form} layout="vertical" initialValues={{ progress: 40, budget: [10, 60] }} onFinish={setResult}>
        <Form.Item name="progress" label="Progres pekerjaan" rules={[{ type: 'number', min: 10, message: 'Minimal 10%' }]}>
          <Slider marks={{ 0: '0%', 50: '50%', 100: '100%' }} step={5} tooltip={{ formatter: (v) => `${v}%` }} />
        </Form.Item>
        <Form.Item name="budget" label="Rentang budget (juta)">
          <Slider range max={100} tooltip={{ formatter: (v) => `${v} jt` }} />
        </Form.Item>
        <Button type="primary" htmlType="submit">
          Simpan
        </Button>
      </Form>
      {result && <pre className="mt-4 text-xs text-ink/70 dark:text-ink-dark/70">{JSON.stringify(result)}</pre>}
    </div>
  );
}
