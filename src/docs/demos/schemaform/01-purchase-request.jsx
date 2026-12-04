/**
 * title: Purchase request dari schema
 * title.en: Purchase request from a schema
 * description: Seluruh form ditulis sebagai JSON: bagian (sections), jenis field, wajib diisi, dan rules. Bagian "Investasi" hanya muncul bila jenis pembelian capex (visibleWhen), dan "Alasan nilai besar" muncul sekaligus menjadi wajib bila nilai di atas Rp 50 jt (requiredWhen). Daftar cost center dan vendor diberikan lewat prop options berdasarkan optionsKey. Nilai field yang tersembunyi tidak ikut dikirim ke onFinish.
 * description.en: The whole form is written as JSON: sections, field types, required fields, and rules. The "Investment" section only shows for capex purchases (visibleWhen), and "Reason for a large amount" appears and becomes required above Rp 50 million (requiredWhen). Cost center and vendor lists come through the options prop by optionsKey. Values of hidden fields are left out of onFinish.
 */
import { useState } from 'react';
import { SchemaForm } from '@/components';
import { MASTER, PR_SCHEMA } from './_schema.js';

export default function Demo() {
  const [result, setResult] = useState(null);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
      <SchemaForm
        schema={PR_SCHEMA}
        options={MASTER}
        locale={{ submit: 'Ajukan PR', reset: 'Kosongkan', upload: 'Lampirkan file' }}
        onFinish={(values) => setResult(values)}
        onFinishFailed={({ errorFields }) => setResult({ errors: errorFields.map((f) => f.name) })}
      />
      <pre className="h-fit overflow-auto rounded-md bg-page p-3 text-xs dark:bg-page-dark">{result ? JSON.stringify(result, null, 2) : 'Klik Ajukan PR untuk melihat nilainya di sini.'}</pre>
    </div>
  );
}
