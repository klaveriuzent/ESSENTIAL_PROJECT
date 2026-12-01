/**
 * title: Halaman 403, 404, dan 500
 * title.en: 403, 404, and 500 pages
 * description: status 403, 404, dan 500 menampilkan gambar kode error, cocok untuk halaman tanpa akses, halaman tidak ditemukan, dan error server.
 * description.en: status 403, 404, and 500 show an error-code picture, handy for no-access, not-found, and server-error pages.
 */
import { useState } from 'react';
import { Button, Radio, Result } from '@/components';

const pages = {
  403: { title: '403', subTitle: 'Sorry, you are not allowed to open this page. Ask your admin for the Purchasing role.' },
  404: { title: '404', subTitle: 'Sorry, the page you visited does not exist.' },
  500: { title: '500', subTitle: 'Sorry, something went wrong on the server. Please try again later.' },
};

export default function Demo() {
  const [status, setStatus] = useState('404');

  return (
    <div className="space-y-2">
      <Radio.Group options={Object.keys(pages)} value={status} onChange={(e) => setStatus(e.target.value)} optionType="button" />
      <Result status={status} {...pages[status]} extra={<Button type="primary">Back home</Button>} />
    </div>
  );
}
