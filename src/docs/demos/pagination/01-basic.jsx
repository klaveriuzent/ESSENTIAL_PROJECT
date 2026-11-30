/**
 * title: Dasar
 * title.en: Basic
 * description: total adalah jumlah data, pageSize jumlah per halaman (default 10). Halaman yang banyak diringkas dengan •••; arahkan kursor ke ••• lalu klik untuk lompat 5 halaman. size="small" untuk versi kecil.
 * description.en: total is the number of items, pageSize the items per page (default 10). Many pages are shortened with •••; hover it and click to jump 5 pages. size="small" for a compact version.
 */
import { Pagination } from '@/components';

export default function Demo() {
  return (
    <div className="space-y-4">
      <Pagination defaultCurrent={1} total={50} align="start" />
      <Pagination defaultCurrent={6} total={500} align="start" />
      <Pagination defaultCurrent={2} total={120} size="small" align="start" />
      <Pagination defaultCurrent={3} total={50} disabled align="start" />
    </div>
  );
}
