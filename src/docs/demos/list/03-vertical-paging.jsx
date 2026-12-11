/**
 * title: Layout vertikal dan paging
 * title.en: Vertical layout and paging
 * description: itemLayout="vertical" menaruh aksi di bawah isi dan memberi ruang untuk extra besar di kanan, cocok untuk pengumuman atau berita internal. pagination memotong data per halaman (props Pagination ditambah position); dengan total, data dianggap satu halaman dari server. loadMore menaruh tombol di bawah daftar.
 * description.en: itemLayout="vertical" puts the actions under the content and leaves room for a large extra on the right, good for announcements or internal news. pagination cuts the data into pages (Pagination props plus position); with total the data is one page from the server. loadMore puts a button under the list.
 * control: loading = boolean
 */
import { useState } from 'react';
import { Button, List, MessageSquareIcon, ThumbsUpIcon } from '@/components';

const topics = ['Jadwal tutup buku akhir tahun', 'Prosedur baru retur barang', 'Pelatihan aplikasi pengadaan', 'Perubahan termin pembayaran vendor', 'Libur bersama dan jadwal piket gudang', 'Pembaruan matriks persetujuan', 'Audit stok triwulan IV'];
const news = topics.map((title, i) => ({
  key: i,
  title,
  text: 'Ringkasan pengumuman untuk seluruh karyawan. Baca selengkapnya di portal internal sebelum tanggal berlaku.',
  likes: 12 + i * 3,
  comments: i * 2,
}));

export default function Demo({ loading = false }) {
  const [shown, setShown] = useState(3);
  return (
    <div className="space-y-8">
      <List
        itemLayout="vertical"
        loading={loading}
        dataSource={news}
        pagination={{ pageSize: 2, align: 'center' }}
        renderItem={(n) => (
          <List.Item
            actions={[
              <span key="like" className="inline-flex items-center gap-1 [&_svg]:size-4">
                <ThumbsUpIcon aria-hidden="true" /> {n.likes}
              </span>,
              <span key="comment" className="inline-flex items-center gap-1 [&_svg]:size-4">
                <MessageSquareIcon aria-hidden="true" /> {n.comments}
              </span>,
            ]}
            extra={<div className="h-20 w-32 rounded-md bg-gradient-to-br from-primary/25 to-info/25" aria-hidden="true" />}
          >
            <List.Item.Meta title={n.title} description={n.text} />
          </List.Item>
        )}
      />
      <List
        size="small"
        bordered
        dataSource={topics.slice(0, shown)}
        rowKey={(t) => t}
        renderItem={(t) => <List.Item>{t}</List.Item>}
        loadMore={
          shown < topics.length ? (
            <Button size="small" onClick={() => setShown((n) => n + 2)}>
              Muat lagi
            </Button>
          ) : null
        }
      />
    </div>
  );
}
