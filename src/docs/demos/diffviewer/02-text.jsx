/**
 * title: Teks per baris
 * title.en: Text line by line
 * description: Dengan dua teks, DiffViewer membandingkan per baris: baris yang dihapus bertanda − merah, baris baru + hijau, dan pada baris yang diubah hanya kata yang berubah yang disorot. Baris yang sama dilipat bila jauh dari perubahan (context mengatur berapa baris yang tetap tampil); klik lipatannya untuk membuka. splitView={false} menampilkan semuanya dalam satu kolom, cocok untuk layar sempit.
 * description.en: Given two texts, DiffViewer compares them line by line: removed lines get a red −, new lines a green +, and in a changed line only the changed words are marked. Unchanged lines far from a change fold away (context sets how many stay visible); click a fold to open it. splitView={false} shows everything in one column, good for narrow screens.
 * control: view = split | unified
 */
import { DiffViewer } from '@/components';

const before = `SYARAT DAN KETENTUAN PEMBELIAN
1. Harga sudah termasuk PPN 11%.
2. Harga berlaku sampai 31 Desember 2026.
3. Pengiriman ke gudang pembeli ditanggung penjual.
4. Barang dikirim paling lambat 14 hari kerja setelah PO diterima.
5. Barang yang rusak saat diterima dapat dikembalikan.
6. Garansi resmi 1 tahun dari tanggal penerimaan.
7. Invoice dikirim ke bagian keuangan pembeli.
8. Pembayaran dilakukan 30 hari setelah invoice diterima.
9. Denda keterlambatan 0,1% per hari dari nilai PO.
10. Perselisihan diselesaikan secara musyawarah.
11. PO ini sah tanpa tanda tangan basah.`;

const after = `SYARAT DAN KETENTUAN PEMBELIAN
1. Harga sudah termasuk PPN 12%.
2. Harga berlaku sampai 31 Maret 2027.
3. Pengiriman ke gudang pembeli ditanggung penjual.
4. Barang dikirim paling lambat 10 hari kerja setelah PO diterima.
5. Barang yang rusak saat diterima dapat dikembalikan.
6. Garansi resmi 1 tahun dari tanggal penerimaan.
7. Invoice dikirim ke bagian keuangan pembeli.
8. Pembayaran dilakukan 30 hari setelah invoice diterima.
9. Denda keterlambatan 0,1% per hari dari nilai PO, paling banyak 5%.
10. Perselisihan diselesaikan secara musyawarah.
11. Perselisihan yang tidak selesai dibawa ke Pengadilan Negeri Jakarta Selatan.
12. PO ini sah tanpa tanda tangan basah.`;

export default function Demo({ view = 'split' }) {
  return (
    <DiffViewer
      oldValue={before}
      newValue={after}
      splitView={view === 'split'}
      context={1}
      oldTitle="Versi 2026"
      newTitle="Versi 2027"
      locale={{ unchanged: (n) => `${n} baris tidak berubah`, noChanges: 'Tidak ada perubahan', added: 'ditambah', removed: 'dihapus' }}
      aria-label="Perubahan syarat dan ketentuan"
    />
  );
}
