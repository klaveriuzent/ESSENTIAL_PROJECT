/**
 * title: Variasi tampilan
 * title.en: Variants
 * description: variant berlaku untuk Input (termasuk Password, Search, TextArea), InputNumber, Select, dan DatePicker. filled: latar abu tanpa garis yang berubah menjadi kotak putih saat difokus. underlined: hanya garis bawah. borderless: tanpa garis sama sekali, mis. untuk isian di dalam tabel. Pasang variant di Form agar semua isian di dalamnya ikut.
 * description.en: variant works on Input (including Password, Search, TextArea), InputNumber, Select, and DatePicker. filled: a grey background without a border that turns into a white box when focused. underlined: only a bottom line. borderless: no border at all, e.g. for fields inside a table. Set variant on Form so every field inside follows.
 * control: variant = outlined | filled* | underlined | borderless
 * control: status = none | error
 */
import { DatePicker, Form, Input, InputNumber, Select } from '@/components';

export default function Demo({ variant = 'filled', status = 'none' }) {
  const st = status === 'error' ? 'error' : undefined;
  return (
    <Form variant={variant} layout="vertical" className="grid max-w-2xl gap-x-4 sm:grid-cols-2">
      <Form.Item label="Title">
        <Input placeholder="e.g. Safety equipment" status={st} />
      </Form.Item>
      <Form.Item label="Vendor">
        <Select placeholder="Choose a vendor" status={st} options={['PT Sinar Jaya', 'CV Maju Bersama'].map((v) => ({ label: v, value: v }))} />
      </Form.Item>
      <Form.Item label="Quantity">
        <InputNumber min={1} defaultValue={10} status={st} />
      </Form.Item>
      <Form.Item label="Needed by">
        <DatePicker status={st} />
      </Form.Item>
      <Form.Item label="Notes" className="sm:col-span-2">
        <Input.TextArea rows={2} placeholder="Optional" status={st} />
      </Form.Item>
    </Form>
  );
}
