/**
 * title: Di halaman detail
 * title.en: On a detail page
 * description: Di samping rincian dokumen, autoGenerate langsung membuat ringkasan saat halaman dibuka, dan defaultText menampilkan ringkasan yang sudah disimpan sebelumnya tanpa memanggil onGenerate. title dan disclaimer bisa diganti; disclaimer={false} menyembunyikan catatan.
 * description.en: Next to the record details, autoGenerate makes the summary as soon as the page opens, and defaultText shows a summary saved earlier without calling onGenerate. title and disclaimer can be changed; disclaimer={false} hides the note.
 */
import { AISummary, Descriptions, Tag } from '@/components';
import { fakeStream } from './_fake.js';

const THREAD = `Diskusi 14 komentar disimpulkan:
- Vendor setuju menurunkan harga Perangkat A menjadi **Rp 12.200.000**.
- Gudang meminta pengiriman ke **Bekasi**, bukan Jakarta.
- Masih menunggu konfirmasi budget dari Finance.`;

export default function Demo() {
  return (
    <div className="mx-auto grid max-w-4xl gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Descriptions
        title="PO-2026-000123"
        bordered
        column={1}
        size="small"
        items={[
          { key: 'v', label: 'Vendor', children: 'PT Alfa Komputer' },
          { key: 't', label: 'Total', children: 'Rp 166.000.000' },
          { key: 's', label: 'Status', children: <Tag color="warning">Menunggu approval</Tag> },
          { key: 'd', label: 'Kirim', children: '15 Januari 2027' },
        ]}
      />
      <div className="grid content-start gap-4">
        <AISummary
          title="Ringkasan diskusi"
          autoGenerate
          onGenerate={({ signal }) => fakeStream(THREAD, signal, 45)}
          locale={{ aiGenerated: 'Dibuat AI', disclaimer: 'Dibuat oleh AI dan bisa keliru.', copy: 'Salin', regenerate: 'Buat ulang', stop: 'Berhenti' }}
        />
        <AISummary
          title="Ringkasan tersimpan"
          defaultText="Harga dan termin sesuai kontrak 2026. **Tidak ada** catatan khusus."
          disclaimer={false}
          onGenerate={({ signal }) => fakeStream('Harga dan termin sesuai kontrak 2026. **Tidak ada** catatan khusus.', signal)}
          locale={{ aiGenerated: 'Dibuat AI', copy: 'Salin', regenerate: 'Buat ulang' }}
        />
      </div>
    </div>
  );
}
