/**
 * title: Isi baris sendiri
 * title.en: Custom rows
 * description: render mengatur isi tiap baris, mis. kode material, nama, dan harga kontrak. onChange menerima (targetKeys, arah, key yang dipindah) sehingga perubahan bisa dicatat. listHeight mengatur tinggi daftar.
 * description.en: render sets the content of each row, e.g. material code, name, and contract price. onChange receives (targetKeys, direction, moved keys) so the change can be logged. listHeight sets the list height.
 */
import { useState } from 'react';
import { Transfer } from '@/components';

const rupiah = (v) => `Rp ${v.toLocaleString('id-ID')}`;

const MATERIALS = [
  { key: 'MAT-100231', title: 'Laptop kerja 14"', unit: 'unit', price: 12_450_000 },
  { key: 'MAT-100587', title: 'Printer laser A4', unit: 'unit', price: 3_200_000 },
  { key: 'MAT-204115', title: 'Helm safety kelas E', unit: 'pcs', price: 185_000 },
  { key: 'MAT-204120', title: 'Sepatu safety', unit: 'pasang', price: 420_000 },
  { key: 'MAT-300042', title: 'Paket ATK kantor', unit: 'paket', price: 450_000 },
  { key: 'MAT-410008', title: 'Oli mesin 15W-40', unit: 'liter', price: 68_000 },
  { key: 'MAT-410112', title: 'Filter solar excavator', unit: 'pcs', price: 540_000 },
];

export default function Demo() {
  const [contract, setContract] = useState(['MAT-204115', 'MAT-204120']);
  const [log, setLog] = useState('');

  return (
    <div className="mx-auto grid max-w-3xl gap-3">
      <Transfer
        dataSource={MATERIALS}
        targetKeys={contract}
        onChange={(keys, direction, moved) => {
          setContract(keys);
          setLog(`${direction === 'right' ? 'Ditambahkan' : 'Dikeluarkan'}: ${moved.join(', ')}`);
        }}
        titles={['Katalog material', 'Kontrak payung 2027']}
        listHeight={260}
        render={(m) => (
          <span className="flex min-w-0 items-center gap-3">
            <span className="min-w-0 flex-1">
              <span className="block truncate">{m.title}</span>
              <span className="block font-mono text-xs text-ink/65 dark:text-ink-dark/60">{m.key}</span>
            </span>
            <span className="shrink-0 text-right text-xs text-ink/70 tabular-nums dark:text-ink-dark/70">
              {rupiah(m.price)}
              <span className="block text-ink/65 dark:text-ink-dark/60">/ {m.unit}</span>
            </span>
          </span>
        )}
        locale={{ items: (n) => `${n} material`, selected: (n, total) => `${n}/${total} material`, notFound: 'Kosong' }}
      />
      <p className="h-5 text-sm text-ink/65 dark:text-ink-dark/60">{log}</p>
    </div>
  );
}
