/**
 * title: Nomor baris, sorotan, dan tinggi
 * title.en: Line numbers, highlights, and height
 * description: lineNumbers menampilkan nomor baris (angka untuk memulai dari baris tertentu); nomornya tidak ikut tersalin. highlightLines menyorot baris yang penting, mis. '3, 6-8'. maxHeight membatasi tinggi agar kode panjang bisa digulir, dan wrap menurunkan baris panjang ke bawah.
 * description.en: lineNumbers shows line numbers (a number starts from that line); the numbers are not copied. highlightLines marks the lines that matter, e.g. '3, 6-8'. maxHeight limits the height so long code scrolls, and wrap breaks long lines instead of scrolling sideways.
 * control: wrap = boolean
 */
import { CodeBlock } from '@/components';

const code = `{
  "plant": "P101",
  "approval": {
    "levels": [
      { "upTo": 10000000, "role": "Kepala Bagian" },
      { "upTo": 50000000, "role": "Manajer Pembelian" },
      { "upTo": 250000000, "role": "Direktur Operasional" },
      { "upTo": null, "role": "Direktur Utama" }
    ],
    "reminderHours": 24,
    "note": "Dokumen di atas batas terakhir selalu membutuhkan persetujuan direksi, termasuk pembelian aset dan kontrak tahunan."
  },
  "currency": "IDR",
  "taxIncluded": false
}`;

export default function Demo({ wrap = false }) {
  return (
    <CodeBlock
      language="json"
      title="approval.json"
      code={code}
      lineNumbers
      highlightLines="3, 6-8"
      maxHeight={260}
      wrap={wrap}
    />
  );
}
