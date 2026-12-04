/**
 * title: Ubah schema sebagai JSON
 * title.en: Edit the schema as JSON
 * description: Form reimbursement ini dibangun dari JSON di kiri; ubah teksnya dan form di kanan langsung mengikuti. Coba ganti columns menjadi 1, tambahkan field baru, atau ubah batas "gt" pada kondisi. Bila JSON salah, form terakhir yang valid tetap tampil; SchemaForm.validateSchema memeriksa nama ganda, jenis field yang tidak dikenal, dan kondisi yang merujuk field yang tidak ada.
 * description.en: This reimbursement form is built from the JSON on the left; edit the text and the form on the right follows right away. Try setting columns to 1, adding a field, or changing the "gt" limit in a condition. While the JSON is broken the last valid form stays; SchemaForm.validateSchema reports duplicate names, unknown field types, and conditions that read a field that does not exist.
 */
import { useMemo, useState } from 'react';
import { Alert, Input, message, SchemaForm } from '@/components';

const START = {
  columns: 2,
  fields: [
    { name: 'employee', label: 'Nama karyawan', required: true },
    { name: 'category', label: 'Kategori', type: 'select', required: true, options: ['Transport', 'Makan', 'Akomodasi', 'Lainnya'] },
    { name: 'date', label: 'Tanggal transaksi', type: 'date', required: true },
    { name: 'amount', label: 'Jumlah', type: 'currency', required: true },
    { name: 'other', label: 'Kategori lainnya', visibleWhen: { field: 'category', eq: 'Lainnya' }, required: true },
    { name: 'approverNote', label: 'Catatan untuk atasan', type: 'textarea', span: 'full', visibleWhen: { field: 'amount', gt: 1000000 }, help: 'Muncul bila jumlah di atas Rp 1.000.000.' },
    { name: 'receipt', label: 'Struk', type: 'upload', span: 'full', required: true },
  ],
};

const MESSAGES = {
  notObject: () => 'Schema harus berupa objek',
  missingName: () => 'field tanpa name',
  duplicateName: (p) => `name "${p.name}" dipakai lebih dari sekali`,
  unknownType: (p) => `jenis "${p.type}" tidak dikenal`,
  unknownField: (p) => `kondisi merujuk field "${p.name}" yang tidak ada`,
  missingOptions: (p) => `daftar pilihan "${p.key}" tidak ada`,
};

export default function Demo() {
  const [text, setText] = useState(() => JSON.stringify(START, null, 2));
  const [schema, setSchema] = useState(START);
  const parsed = useMemo(() => {
    try {
      return { value: JSON.parse(text) };
    } catch (e) {
      return { error: e.message };
    }
  }, [text]);
  const problems = parsed.value ? SchemaForm.validateSchema(parsed.value) : [];

  const change = (e) => {
    setText(e.target.value);
    try {
      const next = JSON.parse(e.target.value);
      if (next && typeof next === 'object' && !Array.isArray(next)) setSchema(next);
    } catch {
      // keep the last valid schema while the text is broken
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="min-w-0">
        <Input.TextArea aria-label="Schema JSON" value={text} onChange={change} rows={22} spellCheck={false} className="font-mono text-xs" />
        {parsed.error && <Alert className="mt-3" type="error" showIcon message="JSON tidak valid" description={parsed.error} />}
        {problems.length > 0 && (
          <Alert
            className="mt-3"
            type="warning"
            showIcon
            message="Periksa schema"
            description={
              <ul className="list-disc pl-4">
                {problems.map((p, i) => (
                  <li key={i}>
                    <code>{p.path || 'schema'}</code>: {MESSAGES[p.code]?.(p) ?? p.code}
                  </li>
                ))}
              </ul>
            }
          />
        )}
      </div>
      <div className="min-w-0 rounded-lg border border-line p-4 dark:border-line-dark">
        <SchemaForm schema={schema} locale={{ submit: 'Ajukan', reset: 'Kosongkan', upload: 'Lampirkan file' }} onFinish={(v) => message.success(`Terkirim: ${Object.keys(v).join(', ')}`)} />
      </div>
    </div>
  );
}
