/**
 * title: Halaman panduan
 * title.en: A guide page
 * description: Typography membungkus satu artikel; Title, Paragraph, dan Text di dalamnya menyusun halaman panduan atau kebijakan yang mudah dibaca, dengan istilah penting ditebalkan dan kode dokumen yang bisa disalin.
 * description.en: Typography wraps one article; the Title, Paragraph and Text inside it make a guide or policy page that reads well, with key terms in bold and document numbers that can be copied.
 */
import { Typography } from '@/components';

const { Title, Paragraph, Text, Link } = Typography;

export default function Demo() {
  return (
    <Typography className="max-w-2xl">
      <Title level={3}>Panduan pengajuan Purchase Request</Title>
      <Paragraph>
        Purchase Request (PR) diajukan oleh pemakai barang dan disetujui berjenjang sesuai nilai. PR di atas{' '}
        <Text strong>Rp 50.000.000</Text> membutuhkan persetujuan direktur.
      </Paragraph>
      <Title level={4}>Sebelum mengajukan</Title>
      <Paragraph>
        Pastikan cost center memiliki sisa anggaran dan barang belum tersedia di gudang. Nomor PR contoh:{' '}
        <Text code copyable>
          PR-2026-00456
        </Text>
        .
      </Paragraph>
      <Paragraph type="secondary">
        Pertanyaan tentang prosedur ini dapat dikirim ke bagian pengadaan melalui <Link href="#helpdesk">helpdesk</Link>.
      </Paragraph>
    </Typography>
  );
}
