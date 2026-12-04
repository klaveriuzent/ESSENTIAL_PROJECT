/**
 * title: Saran di bawah field
 * title.en: A suggestion under a field
 * description: AISuggestion menampilkan nilai yang disarankan oleh layanan aplikasi (AI atau aturan) dengan tombol Terima, Kenapa? (alasan, sumber, dan keyakinan di popover), dan × untuk mengabaikan. Dengan for="id-input", Tab di input itu menerima saran selama input kosong atau berisi awal saran, dan Escape mengabaikannya. current menampilkan koreksi "lama → baru". variant="callout" untuk kotak saran yang lebih menonjol.
 * description.en: AISuggestion shows a value suggested by the app's service (AI or rules) with Accept, Why? (reason, source and confidence in a popover), and × to dismiss. With for="input-id", Tab in that input accepts it while the input is empty or holds its start, and Escape dismisses it. current shows a correction "old → new". variant="callout" for a more prominent suggestion box.
 */
import { useState } from 'react';
import { AISuggestion, Input, InputNumber, Select } from '@/components';

const TEXTS = { suggestion: 'Saran', accept: 'Terima', dismiss: 'Abaikan', why: 'Kenapa?', whyTitle: 'Alasan saran', confidence: 'Keyakinan', source: 'Berdasarkan', tabHint: 'Tab untuk menerima' };

const CATEGORIES = ['Perangkat IT', 'Alat tulis kantor', 'APD', 'Sparepart alat berat'].map((v) => ({ label: v, value: v }));

export default function Demo() {
  const [vendor, setVendor] = useState('');
  const [category, setCategory] = useState(null);
  const [qty, setQty] = useState(10);

  return (
    <div className="mx-auto grid max-w-md gap-5">
      <div>
        <label htmlFor="pr-vendor" className="mb-1 block text-sm font-medium">
          Vendor
        </label>
        <Input id="pr-vendor" value={vendor} onChange={(e) => setVendor(e.target.value)} placeholder="Ketik atau tekan Tab" />
        <AISuggestion
          for="pr-vendor"
          value="PT Sinar Komputindo"
          confidence={0.92}
          reason="Vendor ini memasok 9 dari 12 PO laptop terakhir dengan harga terendah dan pengiriman tepat waktu."
          source="12 PO laptop, Jan–Nov 2026"
          onAccept={setVendor}
          locale={TEXTS}
        />
      </div>

      <div>
        <span className="mb-1 block text-sm font-medium">Kategori material</span>
        <Select options={CATEGORIES} value={category} onChange={setCategory} placeholder="Pilih kategori" aria-label="Kategori material" />
        {!category && <AISuggestion value="Perangkat IT" confidence={0.87} reason='Nama barang "Laptop kerja 14 inci" cocok dengan kategori Perangkat IT.' onAccept={setCategory} locale={TEXTS} />}
      </div>

      <div>
        <span className="mb-1 block text-sm font-medium">Qty</span>
        <InputNumber value={qty} onChange={setQty} min={1} aria-label="Qty" />
        <AISuggestion
          variant="callout"
          className="mt-2"
          title="Koreksi qty"
          current={10}
          value={12}
          confidence={0.78}
          reason="Permintaan dari 2 unit lain untuk barang yang sama masih terbuka; menggabungkannya menghemat ongkos kirim."
          onAccept={setQty}
          locale={TEXTS}
        />
      </div>
    </div>
  );
}
