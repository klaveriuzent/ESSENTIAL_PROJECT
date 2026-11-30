/**
 * title: Tata letak, ukuran, dan nonaktif
 * title.en: Layout, size, and disabled
 * description: layout mengatur posisi label: horizontal (label di kiri, lebar lewat labelCol/wrapperCol dari 24 kolom), vertical (label di atas), atau inline (satu baris, cocok untuk filter). size dan disabled di Form berlaku untuk semua field di dalamnya.
 * description.en: layout sets where labels go: horizontal (label on the left, widths via labelCol/wrapperCol out of 24 columns), vertical (label on top), or inline (one row, handy for filters). size and disabled on Form apply to every field inside.
 */
import { useState } from 'react';
import { Button, Form, Input, Radio, Select, Switch } from '@/components';

export default function Demo() {
  const [layout, setLayout] = useState('horizontal');
  const [size, setSize] = useState('middle');
  const [disabled, setDisabled] = useState(false);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-4 text-sm">
        <Radio.Group optionType="button" buttonStyle="solid" size="small" value={layout} onChange={(e) => setLayout(e.target.value)} options={['horizontal', 'vertical', 'inline']} />
        <Radio.Group optionType="button" size="small" value={size} onChange={(e) => setSize(e.target.value)} options={['small', 'middle', 'large']} />
        <label className="flex items-center gap-2">
          <Switch size="small" checked={disabled} onChange={setDisabled} /> disabled
        </label>
      </div>
      <Form
        key={layout}
        layout={layout}
        size={size}
        disabled={disabled}
        labelCol={layout === 'horizontal' ? { span: 6 } : undefined}
        wrapperCol={layout === 'horizontal' ? { span: 14 } : undefined}
        className={layout === 'vertical' ? 'max-w-md' : undefined}
      >
        <Form.Item name="keyword" label="Keyword">
          <Input placeholder="PO number or vendor" />
        </Form.Item>
        <Form.Item name="status" label="Status">
          <Select
            placeholder="Any status"
            allowClear
            className={layout === 'inline' ? 'w-40' : undefined}
            options={['Approved', 'Pending', 'Rejected'].map((s) => ({ label: s, value: s }))}
          />
        </Form.Item>
        <Form.Item labelCol={layout === 'horizontal' ? { span: 6 } : undefined}>
          <Button type="primary" htmlType="submit">
            Search
          </Button>
        </Form.Item>
      </Form>
    </>
  );
}
