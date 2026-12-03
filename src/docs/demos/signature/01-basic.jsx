/**
 * title: Tanda tangan saat menyetujui
 * title.en: Signing an approval
 * description: Tanda tangani area putih dengan mouse, jari, atau pena. Setiap goresan memanggil onChange dengan gambar PNG (data URL); tombol ↺ membatalkan goresan terakhir dan × menghapus semuanya. Di dalam Form.Item, rules required menolak area yang masih kosong. Setelah disetujui, hasilnya bisa ditampilkan lagi dengan readOnly atau sebagai gambar biasa.
 * description.en: Sign the white pad with a mouse, finger, or pen. Every stroke calls onChange with a PNG image (data URL); ↺ undoes the last stroke and × clears everything. Inside Form.Item, a required rule rejects an empty pad. Once approved, the result can be shown again with readOnly or as a plain image.
 */
import { useState } from 'react';
import { Button, Form, Signature } from '@/components';

export default function Demo() {
  const [signed, setSigned] = useState(null);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Form layout="vertical" onFinish={(values) => setSigned(values.signature)}>
        <Form.Item label="Approver signature" name="signature" rules={[{ required: true, message: 'Please sign before approving' }]}>
          <Signature />
        </Form.Item>
        <Button type="primary" htmlType="submit">
          Approve PR-2026-0042
        </Button>
      </Form>
      <div>
        <div className="mb-1.5 text-sm font-medium text-ink/85 dark:text-ink-dark/85">Saved signature (readOnly)</div>
        {signed ? (
          <Signature value={signed} readOnly height={120} />
        ) : (
          <p className="text-sm text-ink/55 dark:text-ink-dark/55">Approve the request to see the saved image here.</p>
        )}
      </div>
    </div>
  );
}
