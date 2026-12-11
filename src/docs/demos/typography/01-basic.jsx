/**
 * title: Judul, teks, dan dekorasi
 * title.en: Titles, text and decorations
 * description: Typography.Title membuat judul h1 sampai h5 (level). Typography.Text untuk teks sebaris dengan type (secondary, success, warning, danger), disabled, dan dekorasi strong, italic, underline, delete, mark, code, keyboard yang digambar dengan elemen HTML-nya sendiri. Typography.Link untuk tautan.
 * description.en: Typography.Title makes h1 to h5 headings (level). Typography.Text is inline text with a type (secondary, success, warning, danger), disabled, and the decorations strong, italic, underline, delete, mark, code and keyboard, each drawn with its own HTML element. Typography.Link is for links.
 */
import { Divider, Flex, Typography } from '@/components';

const { Title, Text, Link } = Typography;

export default function Demo() {
  return (
    <Typography>
      <Title>Judul h1</Title>
      <Title level={2}>Judul h2</Title>
      <Title level={3}>Judul h3</Title>
      <Title level={4}>Judul h4</Title>
      <Title level={5}>Judul h5</Title>
      <Divider />
      <Flex vertical gap={6} className="text-sm">
        <Text>Teks biasa</Text>
        <Text type="secondary">Teks sekunder (secondary)</Text>
        <Text type="success">Disetujui (success)</Text>
        <Text type="warning">Menunggu konfirmasi vendor (warning)</Text>
        <Text type="danger">Melebihi anggaran (danger)</Text>
        <Text disabled>Nonaktif (disabled)</Text>
        <Text strong>Tebal (strong)</Text>
        <Text italic>Miring (italic)</Text>
        <Text underline>Garis bawah (underline)</Text>
        <Text delete>Dicoret (delete)</Text>
        <Text mark>Stabilo (mark)</Text>
        <Text code>PO-2026-00123</Text>
        <Text>
          Tekan <Text keyboard>Ctrl</Text> + <Text keyboard>K</Text> untuk mencari
        </Text>
        <Link href="#po">Buka dokumen PO</Link>
        <Link href="#po" disabled>
          Tautan nonaktif
        </Link>
      </Flex>
    </Typography>
  );
}
