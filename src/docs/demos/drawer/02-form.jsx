/**
 * title: Form di drawer, extra, dan footer
 * title.en: Form in a drawer, extra, and footer
 * description: Drawer cocok untuk form yang panjang. extra menaruh tombol di kanan judul, footer di bagian bawah. size="large" membuat lebar 736px (atau atur width sendiri).
 * description.en: Drawers suit long forms. extra puts buttons on the right of the title, footer at the bottom. size="large" makes it 736px wide (or set width yourself).
 */
import { useState } from 'react';
import { Button, DatePicker, Drawer, Form, Input, Select } from '@/components';

export default function Demo() {
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();

  const save = async () => {
    try {
      await form.validateFields();
      setOpen(false);
    } catch {
      // errors are shown under the fields
    }
  };

  return (
    <>
      <Button type="primary" onClick={() => setOpen(true)}>
        New vendor
      </Button>
      <Drawer
        title="New vendor"
        size="large"
        open={open}
        onClose={() => setOpen(false)}
        extra={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="primary" onClick={save}>
              Save
            </Button>
          </>
        }
        footer={<span className="text-ink/65 dark:text-ink-dark/65">Fields marked * are required.</span>}
      >
        <Form form={form} layout="vertical">
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Form.Item name="name" label="Company name" rules={[{ required: true }]}>
              <Input placeholder="PT ..." />
            </Form.Item>
            <Form.Item name="email" label="Email" rules={[{ required: true }, { type: 'email' }]}>
              <Input placeholder="sales@vendor.co.id" />
            </Form.Item>
            <Form.Item name="category" label="Category" rules={[{ required: true }]}>
              <Select
                placeholder="Choose a category"
                options={['Office supplies', 'Spare parts', 'Chemicals', 'IT equipment'].map((c) => ({ label: c, value: c }))}
              />
            </Form.Item>
            <Form.Item name="since" label="Partner since">
              <DatePicker />
            </Form.Item>
          </div>
          <Form.Item name="address" label="Address">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Drawer>
    </>
  );
}
