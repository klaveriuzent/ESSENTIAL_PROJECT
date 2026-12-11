/**
 * title: Dasar
 * title.en: Basic
 * description: dataSource dan renderItem menggambar tiap item sebagai List.Item; List.Item.Meta berisi avatar, judul, dan deskripsi. actions tampil di ujung kanan dengan garis di antaranya, extra untuk nominal atau status. header, footer, bordered, dan size mengatur bingkainya.
 * description.en: dataSource and renderItem draw each item as a List.Item; List.Item.Meta holds the avatar, title and description. actions sit at the end with a line between them, extra holds an amount or a status. header, footer, bordered and size set the frame.
 * control: size = small | default* | large
 * control: bordered = boolean on
 */
import { Avatar, Button, List, Tag, initialsOf } from '@/components';

const docs = [
  { key: 'PR-0456', title: 'PR-2026-00456 · Pompa air 5 HP', by: 'Rina Kartika', when: '2 jam lalu', amount: 'Rp 18.500.000', status: ['processing', 'Menunggu'] },
  { key: 'PR-0457', title: 'PR-2026-00457 · Kertas A4 80 gsm', by: 'Budi Santoso', when: 'Kemarin', amount: 'Rp 2.150.000', status: ['success', 'Disetujui'] },
  { key: 'PR-0458', title: 'PR-2026-00458 · Laptop staf baru', by: 'Dewi Lestari', when: '3 hari lalu', amount: 'Rp 42.000.000', status: ['error', 'Ditolak'] },
];

export default function Demo({ size = 'default', bordered = true }) {
  return (
    <List
      size={size}
      bordered={bordered}
      header="Purchase Request terbaru"
      footer="3 dari 128 dokumen"
      dataSource={docs}
      renderItem={(d) => (
        <List.Item
          extra={<Tag color={d.status[0]}>{d.status[1]}</Tag>}
          actions={[
            <Button key="open" type="link" size="small">
              Buka
            </Button>,
            <Button key="more" type="link" size="small">
              Riwayat
            </Button>,
          ]}
        >
          <List.Item.Meta
            avatar={<Avatar seed={d.by}>{initialsOf(d.by)}</Avatar>}
            title={<a href={`#${d.key}`}>{d.title}</a>}
            description={`${d.by} · ${d.when} · ${d.amount}`}
          />
        </List.Item>
      )}
    />
  );
}
