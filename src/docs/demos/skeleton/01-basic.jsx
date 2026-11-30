/**
 * title: Dasar
 * title.en: Basic
 * description: Kerangka abu-abu sebagai pengganti isi selama data dimuat, supaya halaman tidak melompat saat data datang. active memberi efek kilau, avatar menambah lingkaran, paragraph.rows mengatur jumlah baris.
 * description.en: Grey placeholders standing in for content while data loads, so the page does not jump when it arrives. active adds a shimmer, avatar adds a circle, paragraph.rows sets the number of lines.
 */
import { Skeleton } from '@/components';

export default function Demo() {
  return (
    <div className="space-y-8">
      <Skeleton />
      <Skeleton active avatar paragraph={{ rows: 3 }} />
      <Skeleton active round title={false} paragraph={{ rows: 2, width: ['100%', '40%'] }} />
    </div>
  );
}
