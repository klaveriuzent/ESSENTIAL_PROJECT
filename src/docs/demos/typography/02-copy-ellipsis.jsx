/**
 * title: Salin dan teks panjang
 * title.en: Copy and long text
 * description: copyable menambah tombol salin; copyable={{ text }} menyalin teks lain dari yang tampil. ellipsis memotong teks dengan "…": pada Text satu baris (tooltip menampilkan teks lengkap), pada Paragraph dan Title setelah rows baris. expandable menambah tombol "selengkapnya"; expandable="collapsible" juga bisa menutupnya kembali.
 * description.en: copyable adds a copy button; copyable={{ text }} copies another text than the one shown. ellipsis cuts text with "…": one line on Text (tooltip shows the full text), after `rows` lines on Paragraph and Title. expandable adds a "more" button; expandable="collapsible" can also close it again.
 * control: rows = 1 | 2* | 3
 */
import { Flex, Typography } from '@/components';

const { Paragraph, Text, Title } = Typography;

const note =
  'Pengadaan ini mencakup penggantian pompa air di tiga lokasi gudang. Vendor wajib melakukan survei lokasi sebelum mengirim penawaran final, termasuk pengecekan jalur pipa dan kebutuhan daya listrik. Pembayaran dilakukan dua tahap: 40% setelah barang tiba dan diperiksa, 60% setelah instalasi selesai dan berita acara serah terima ditandatangani kedua belah pihak.';

export default function Demo({ rows = '2' }) {
  return (
    <Flex vertical gap="middle" className="max-w-xl text-sm">
      <Text copyable>PO-2026-00123</Text>
      <Text copyable={{ text: 'https://portal.contoh.co.id/po/2026-00123' }}>Tautan dokumen</Text>
      <Text ellipsis={{ tooltip: true }} className="w-64">
        Pompa sentrifugal 5 HP lengkap dengan panel kontrol dan pelindung tekanan
      </Text>
      <Title level={5} ellipsis={{ rows: 1 }} className="max-w-64">
        Penggantian pompa air di gudang utama, gudang timur, dan gudang barat
      </Title>
      <Paragraph ellipsis={{ rows: Number(rows), expandable: 'collapsible' }}>{note}</Paragraph>
      <Paragraph ellipsis={{ rows: Number(rows), expandable: true, symbol: 'Baca catatan lengkap' }} copyable>
        {note}
      </Paragraph>
    </Flex>
  );
}
