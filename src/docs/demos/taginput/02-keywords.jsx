/**
 * title: Kata kunci & ukuran
 * title.en: Keywords & sizes
 * description: Tanpa validate, teks apa pun jadi chip, mis. kata kunci spesifikasi material. Di sini tokenSeparators hanya [';'] karena kata kunci bisa berisi koma (0,75 mm). size mengatur tinggi field dan chip; disabled menonaktifkan semuanya. Di dalam Form.Item, TagInput menerima value dan onChange dari form seperti field lain.
 * description.en: Without validate any text becomes a chip, e.g. keywords of a material specification. Here tokenSeparators is only [';'] because a keyword may hold a comma (0,75 mm). size sets the height of the field and chips; disabled turns it all off. Inside Form.Item, TagInput takes value and onChange from the form like any other field.
 * control: size = middle | small | large
 */
import { useState } from 'react';
import { Button, Form, TagInput } from '@/components';

export default function Demo({ size = 'middle' }) {
  const [form] = Form.useForm();
  const [result, setResult] = useState(null);

  return (
    <div className="mx-auto grid max-w-lg gap-4">
      <Form form={form} layout="vertical" size={size} initialValues={{ keywords: ['baja ringan', 'galvalum', 'tebal 0,75 mm'] }} onFinish={setResult}>
        <Form.Item name="keywords" label="Kata kunci spesifikasi" rules={[{ required: true, message: 'Isi minimal satu kata kunci' }]}>
          <TagInput tokenSeparators={[';']} placeholder="Ketik lalu Enter atau ;" />
        </Form.Item>
        <Form.Item label="Tag dari master data (nonaktif)">
          <TagInput disabled defaultValue={['ATK', 'Konsumabel']} />
        </Form.Item>
        <Button type="primary" htmlType="submit" size={size}>
          Simpan
        </Button>
      </Form>
      {result && <pre className="text-xs text-ink/70 dark:text-ink-dark/70">{JSON.stringify(result)}</pre>}
    </div>
  );
}
