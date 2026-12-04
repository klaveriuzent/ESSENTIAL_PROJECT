/**
 * title: Anggota grup approver
 * title.en: Approver group members
 * description: Centang user di kiri lalu klik › untuk memasukkannya ke grup, atau klik dua kali satu baris untuk memindahkannya langsung. Nilainya targetKeys: key di daftar kanan. Kotak di judul mencentang semua; showSearch memberi pencarian per daftar (nama atau deskripsi). User yang disabled tidak bisa dipindah. oneWay hanya memindah ke kanan; tiap baris kanan punya tombol hapus.
 * description.en: Tick users on the left and click › to add them to the group, or double-click a row to move it at once. The value is targetKeys: the keys in the right list. The header box ticks everything; showSearch adds a search per list (name or description). Disabled users cannot move. oneWay only moves right; each right row gets a remove button.
 * control: oneWay = boolean
 */
import { useState } from 'react';
import { Transfer } from '@/components';

const USERS = [
  { key: 'u01', title: 'Andi Pratama', description: 'Manager Purchasing' },
  { key: 'u02', title: 'Budi Santoso', description: 'Kepala Gudang' },
  { key: 'u03', title: 'Citra Lestari', description: 'Finance Controller' },
  { key: 'u04', title: 'Dewi Anggraini', description: 'Direktur Operasional' },
  { key: 'u05', title: 'Eko Saputra', description: 'Staff Purchasing' },
  { key: 'u06', title: 'Fajar Nugroho', description: 'Manager Cabang', disabled: true },
  { key: 'u07', title: 'Gita Permata', description: 'Kepala Akuntansi' },
  { key: 'u08', title: 'Hendra Wijaya', description: 'Manager IT' },
  { key: 'u09', title: 'Indah Sari', description: 'Direktur Keuangan' },
];

export default function Demo({ oneWay = false }) {
  const [members, setMembers] = useState(['u04', 'u09']);

  return (
    <div className="mx-auto grid max-w-3xl gap-3">
      <Transfer
        dataSource={USERS}
        targetKeys={members}
        onChange={setMembers}
        titles={['Semua user', 'Approver PO > Rp 100 jt']}
        showSearch
        oneWay={oneWay}
        locale={{
          items: (n) => `${n} user`,
          selected: (n, total) => `${n}/${total} user`,
          searchPlaceholder: 'Cari',
          notFound: 'Tidak ada user',
          selectAll: 'Pilih semua',
          moveRight: 'Masukkan ke grup',
          moveLeft: 'Keluarkan dari grup',
          remove: (name) => `Keluarkan ${name}`,
        }}
      />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">targetKeys: {JSON.stringify(members)}</p>
    </div>
  );
}
