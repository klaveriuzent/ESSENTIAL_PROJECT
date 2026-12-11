/**
 * title: Dasar
 * title.en: Basic
 * description: options boleh berupa teks biasa atau objek { value, label, icon, disabled }. onChange memberi nilai yang dipilih. Penanda putih bergeser halus ke pilihan baru (diam saja bila pengguna meminta gerakan dikurangi). Tombol panah memindah pilihan seperti radio. block membuatnya selebar wadah.
 * description.en: options can be plain text or objects { value, label, icon, disabled }. onChange gives the chosen value. The white thumb slides to the new choice (it does not move when the user asks for reduced motion). The arrow keys move the choice like a radio group. block makes it as wide as its parent.
 * control: size = small | middle* | large
 * control: shape = default* | round
 */
import { useState } from 'react';
import { Segmented, Typography } from '@/components';

export default function Demo({ size = 'middle', shape = 'default' }) {
  const [period, setPeriod] = useState('Mingguan');
  return (
    <div className="space-y-4">
      <Segmented options={['Harian', 'Mingguan', 'Bulanan', 'Tahunan']} value={period} onChange={setPeriod} size={size} shape={shape} aria-label="Periode" />
      <Typography.Text type="secondary" className="block text-sm">
        Menampilkan pengeluaran {period.toLowerCase()}.
      </Typography.Text>
      <Segmented
        options={[
          { value: 'all', label: 'Semua' },
          { value: 'mine', label: 'Milik saya' },
          { value: 'archived', label: 'Arsip', disabled: true },
        ]}
        defaultValue="all"
        size={size}
        shape={shape}
        aria-label="Filter dokumen"
      />
      <Segmented block options={['Draft', 'Diajukan', 'Disetujui', 'Ditolak']} size={size} shape={shape} aria-label="Status" />
    </div>
  );
}
