/**
 * title: Halaman 403, 404, dan 500
 * title.en: 403, 404, and 500 pages
 * description: status 403, 404, dan 500 menampilkan gambar kode error, cocok untuk halaman tanpa akses, halaman tidak ditemukan, dan error server.
 * description.en: status 403, 404, and 500 show an error-code picture, handy for no-access, not-found, and server-error pages.
 * control: status = 403 | 404* | 500
 */
import { Button, Result } from '@/components';

const pages = {
  403: { title: '403', subTitle: 'Sorry, you are not allowed to open this page. Ask your admin for the Purchasing role.' },
  404: { title: '404', subTitle: 'Sorry, the page you visited does not exist.' },
  500: { title: '500', subTitle: 'Sorry, something went wrong on the server. Please try again later.' },
};

export default function Demo({ status = '404' }) {
  return <Result status={status} {...pages[status]} extra={<Button type="primary">Back home</Button>} />;
}
