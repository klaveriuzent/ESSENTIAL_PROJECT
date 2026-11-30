/**
 * title: Form di dalam modal
 * title.en: Form inside a modal
 * description: Pola yang sering dipakai: tombol OK memanggil form.validateFields(); bila valid, simpan lalu tutup. form.resetFields() saat simpan maupun batal membuat form kosong lagi untuk pembukaan berikutnya.
 * description.en: A common pattern: OK calls form.validateFields(); when valid, save and close. form.resetFields() on both save and cancel gives a fresh form the next time it opens.
 */
import { useState } from 'react';
import { Button, Form, Input, InputNumber, Modal, Select } from '@/components';

export default function Demo() {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState([]);
  const [form] = Form.useForm();

  const close = () => {
    setOpen(false);
    form.resetFields();
  };

  const ok = async () => {
    try {
      const values = await form.validateFields();
      setSaved((list) => [...list, values]);
      close();
    } catch {
      // errors are shown under the fields
    }
  };

  return (
    <>
      <Button type="primary" onClick={() => setOpen(true)}>
        New item
      </Button>
      <ul className="mt-3 list-inside list-disc text-sm">
        {saved.map((s, i) => (
          <li key={i}>
            {s.name} · {s.qty} {s.unit}
          </li>
        ))}
      </ul>
      <Modal title="New item" open={open} onOk={ok} onCancel={close} okText="Save">
        <Form form={form} layout="vertical" initialValues={{ qty: 1, unit: 'pcs' }}>
          <Form.Item name="name" label="Item name" rules={[{ required: true }]}>
            <Input placeholder="e.g. Safety Helmet" />
          </Form.Item>
          <div className="grid grid-cols-2 gap-4">
            <Form.Item name="qty" label="Quantity" rules={[{ required: true }]}>
              <InputNumber min={1} />
            </Form.Item>
            <Form.Item name="unit" label="Unit">
              <Select options={['pcs', 'box', 'kg', 'liter'].map((u) => ({ label: u, value: u }))} />
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </>
  );
}
