/**
 * title: Dasar
 * title.en: Basic
 * description: Kode dengan warna sintaks, judul (mis. nama file), dan tombol salin di kanan atas. Setelah disalin, tombolnya berubah sebentar menjadi tanda centang dan pembaca layar mendengar "Tersalin".
 * description.en: Code with syntax colors, a title (e.g. a file name), and a copy button at the top right. After a copy the button briefly turns into a check mark and screen readers hear "Copied".
 */
import { CodeBlock } from '@/components';

const code = `import { apiClient } from './api';

// Ambil PO yang menunggu persetujuan
export async function pendingOrders(plant) {
  const res = await apiClient.get('/purchase-orders', { params: { plant, status: 'waiting' } });
  return res.data.items.filter((po) => po.amount > 0);
}`;

export default function Demo() {
  return <CodeBlock language="js" title="orders.js" code={code} />;
}
