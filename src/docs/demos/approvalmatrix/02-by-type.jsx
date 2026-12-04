/**
 * title: Per jenis dokumen (hanya baca)
 * title.en: Per document type (read-only)
 * description: Satu aturan per jenis dokumen (match.type), ditampilkan dengan readOnly untuk halaman kebijakan atau info di formulir. Langkah dengan beberapa approver ditandai "Semua, paralel" atau "Cukup salah satu" (mode 'any'). dimensions berisi pilihan per syarat (jenis dokumen, cost center, kategori); bila readOnly dimatikan, syarat tiap aturan bisa diubah dan aturan bisa ditambah atau dihapus. Bila beberapa aturan cocok, aturan dengan syarat paling banyak yang dipakai.
 * description.en: One rule per document type (match.type), shown with readOnly for a policy page or as info on a form. Steps with several approvers are marked "All, in parallel" or "Any one of them" (mode 'any'). dimensions holds the choices per condition (document type, cost center, category); with readOnly off, each rule's conditions can be changed and rules added or removed. When several rules fit, the one with the most conditions wins.
 * control: readOnly = boolean on
 */
import { useState } from 'react';
import { ApprovalMatrix } from '@/components';
import { DOC_TYPES, LOCALE, MATRIX } from './_data.js';

const dimensions = {
  type: DOC_TYPES,
  category: ['Barang', 'Jasa', 'Aset', 'IT'],
};

export default function Demo({ readOnly = true }) {
  const [value, setValue] = useState(MATRIX);
  return <ApprovalMatrix value={value} onChange={setValue} readOnly={readOnly} dimensions={dimensions} locale={LOCALE} />;
}
