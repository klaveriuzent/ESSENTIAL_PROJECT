/**
 * title: Jumlah per halaman, lompat, dan total
 * title.en: Page size, quick jumper, and total
 * description: showSizeChanger menampilkan pilihan jumlah per halaman (otomatis bila total > 50), showQuickJumper menampilkan kotak "Go to", showTotal menampilkan teks jumlah data. current + onChange membuatnya controlled. align mengatur posisi (start, center, end).
 * description.en: showSizeChanger shows the page size select (automatic when total > 50), showQuickJumper shows a "Go to" box, showTotal shows an item count text. current + onChange make it controlled. align sets the position (start, center, end).
 */
import { useState } from 'react';
import { Pagination } from '@/components';

export default function Demo() {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(20);

  return (
    <div className="space-y-4">
      <Pagination
        current={page}
        pageSize={size}
        total={485}
        onChange={(p, s) => {
          setPage(p);
          setSize(s);
        }}
        showSizeChanger
        showQuickJumper
        showTotal={(total, [from, to]) => `${from}-${to} of ${total} items`}
        align="start"
      />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">
        page: {page}, pageSize: {size}
      </p>
      <Pagination total={85} align="center" />
    </div>
  );
}
