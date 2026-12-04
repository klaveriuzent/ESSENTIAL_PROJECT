/**
 * title: Dasar
 * title.en: Basic
 * description: Isian teks bebas dengan saran di bawahnya. options bisa berupa string atau { value, label, description }; saran disaring sesuai teks yang diketik dan bagian yang cocok ditebalkan. Panah atas/bawah memilih, Enter mengisi, Esc menutup. Bila nama vendor belum ada di daftar, teks yang diketik tetap menjadi nilainya. backfill mengisi field saat bergerak dengan panah.
 * description.en: A free text field with suggestions below it. options can be strings or { value, label, description }; suggestions are filtered by the typed text and the matching part is bold. Up / down choose, Enter fills in, Esc closes. When a vendor name is not in the list yet, the typed text simply stays the value. backfill fills the field while moving with the arrows.
 * control: backfill = boolean
 */
import { useState } from 'react';
import { AutoComplete } from '@/components';

const VENDORS = [
  { value: 'PT Sinar Komputindo', description: 'IT & elektronik · Medan' },
  { value: 'PT Mitra Stationery', description: 'ATK · Jakarta' },
  { value: 'CV Aman Jaya Safety', description: 'APD · Pekanbaru' },
  { value: 'PT Sumber Baja Prima', description: 'Material konstruksi · Palembang' },
  { value: 'PT Sinar Logistik Nusantara', description: 'Jasa angkut · Jakarta' },
  { value: 'CV Karya Mandiri Teknik', description: 'Sparepart mesin · Medan', disabled: true },
];

export default function Demo({ backfill = false }) {
  const [vendor, setVendor] = useState('');
  const [picked, setPicked] = useState(null);

  return (
    <div className="mx-auto grid max-w-md gap-2">
      <span className="text-sm font-medium">Nama vendor</span>
      <AutoComplete
        options={VENDORS}
        value={vendor}
        onChange={setVendor}
        onSelect={(v) => setPicked(v)}
        backfill={backfill}
        allowClear
        placeholder="Ketik nama vendor, mis. sinar"
        locale={{ notFound: 'Vendor baru, belum terdaftar' }}
        aria-label="Nama vendor"
      />
      <p className="text-sm text-ink/60 dark:text-ink-dark/60">
        value: {JSON.stringify(vendor)} · onSelect: {JSON.stringify(picked)}
      </p>
    </div>
  );
}
