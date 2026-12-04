/**
 * title: Siapa yang menyetujui?
 * title.en: Who approves this?
 * description: Sebelum dokumen diajukan, resolveApprovalMatrix(matriks, { type, amount, costCenter, category }) mencari aturan dan rentang yang berlaku lalu mengembalikan daftar langkah dalam bentuk items ApprovalFlow. Approver paralel menjadi satu level per orang, langkah "cukup salah satu" menjadi satu level dengan nama-nama kandidat. highlight menandai aturan dan rentang yang sama di matriks. Ubah jenis dokumen atau nilainya untuk melihat rantai approval berubah.
 * description.en: Before a document is submitted, resolveApprovalMatrix(matrix, { type, amount, costCenter, category }) finds the rule and band that apply and returns the steps as ApprovalFlow items. Parallel approvers become one level per person; an "any one of them" step becomes one level with the candidate names. highlight marks the same rule and band in the matrix. Change the document type or amount to see the approval chain change.
 */
import { useMemo, useState } from 'react';
import { ApprovalFlow, ApprovalMatrix, CurrencyInput, Empty, resolveApprovalMatrix, Select } from '@/components';
import { DOC_TYPES, LOCALE, MATRIX } from './_data.js';

export default function Demo() {
  const [doc, setDoc] = useState({ type: 'PO', amount: 150_000_000 });
  const items = useMemo(
    () =>
      resolveApprovalMatrix(MATRIX, doc, { anyJoin: ' atau ' }).map((it) => ({
        ...it,
        title: `Langkah ${it.step} · ${it.title}`,
        status: 'waiting',
        approver: { ...it.approver, description: it.parallel ? 'paralel' : it.mode === 'any' ? 'cukup salah satu' : undefined },
      })),
    [doc]
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <div className="space-y-4">
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Jenis dokumen</span>
          <Select options={DOC_TYPES} value={doc.type} onChange={(type) => setDoc((d) => ({ ...d, type }))} aria-label="Jenis dokumen" />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Nilai dokumen</span>
          <CurrencyInput value={doc.amount} onChange={(amount) => setDoc((d) => ({ ...d, amount }))} />
        </label>
        <div>
          <div className="mb-2 text-sm font-medium">Yang akan menyetujui</div>
          {items.length ? <ApprovalFlow items={items} locale={{ waiting: 'Belum' }} /> : <Empty description="Tidak ada aturan untuk nilai ini" />}
        </div>
      </div>
      <ApprovalMatrix value={MATRIX} readOnly highlight={doc} dimensions={{ type: DOC_TYPES }} locale={LOCALE} />
    </div>
  );
}
