/**
 * title: Sederhana
 * title.en: Simple
 * description: simple hanya menampilkan "< [halaman] / jumlah >". Ketik nomor halaman lalu Enter untuk pindah. Cocok untuk tempat sempit, misalnya di dalam kartu atau di layar HP. locale mengganti teks bawaan.
 * description.en: simple shows only "< [page] / count >". Type a page number and press Enter to move. Good for narrow places, such as inside a card or on phones. locale overrides the built-in texts.
 */
import { Pagination } from '@/components';

export default function Demo() {
  return (
    <div className="space-y-4">
      <Pagination simple defaultCurrent={2} total={50} align="start" />
      <Pagination simple size="small" defaultCurrent={2} total={50} align="start" />
      <Pagination
        total={300}
        showQuickJumper
        align="start"
        locale={{ itemsPerPage: '/ halaman', jumpTo: 'Ke halaman', prevPage: 'Sebelumnya', nextPage: 'Berikutnya' }}
      />
    </div>
  );
}
