/**
 * title: Mengatur form dari kode (useForm)
 * title.en: Controlling the form from code (useForm)
 * description: Form.useForm() memberi objek form untuk membaca dan mengubah nilai dari luar: setFieldsValue, getFieldsValue, resetFields, validateFields, dan submit. onValuesChange memberi tahu setiap perubahan.
 * description.en: Form.useForm() returns a form object to read and change values from outside: setFieldsValue, getFieldsValue, resetFields, validateFields, and submit. onValuesChange reports every change.
 */
import { useState } from 'react';
import { Button, Form, Input, InputNumber } from '@/components';

export default function Demo() {
  const [form] = Form.useForm();
  const [log, setLog] = useState('');

  return (
    <div className="max-w-lg">
      <Form form={form} layout="vertical" onValuesChange={(changed) => setLog(`changed: ${JSON.stringify(changed)}`)} onFinish={(v) => setLog(`onFinish: ${JSON.stringify(v)}`)}>
        <div className="grid gap-x-4 sm:grid-cols-2">
          <Form.Item name="item" label="Item" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="price" label="Unit price" rules={[{ required: true }]}>
            <InputNumber min={0} prefix="Rp" />
          </Form.Item>
        </div>
      </Form>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => form.setFieldsValue({ item: 'Laptop', price: 15000000 })}>Fill sample</Button>
        <Button onClick={() => setLog(`getFieldsValue: ${JSON.stringify(form.getFieldsValue())}`)}>Read values</Button>
        <Button onClick={() => form.resetFields()}>Reset</Button>
        <Button type="primary" onClick={() => form.submit()}>
          Submit
        </Button>
      </div>
      <p className="mt-3 font-mono text-xs text-ink/70 dark:text-ink-dark/70">{log || '…'}</p>
    </div>
  );
}
