/**
 * title: Widget sendiri dan master data dari server
 * title.en: Custom widget and master data from a server
 * description: Prop widgets mendaftarkan jenis field baru. Di sini "bankAccount" menggabungkan pilihan bank dan nomor rekening menjadi satu nilai { bank, number }; widget menerima value, onChange, id, aria-labelledby, status, dan options, dan renderReadOnly menentukan tampilannya di mode baca saja. Kategori vendor dimuat terlambat (seolah dari server) lalu diberikan lewat prop options, dan field Kategori baru aktif setelah nama perusahaan diisi (disabledWhen).
 * description.en: The widgets prop registers new field types. Here "bankAccount" combines a bank choice and an account number into one value { bank, number }; the widget gets value, onChange, id, aria-labelledby, status, and options, and renderReadOnly decides how it shows in read-only mode. Vendor categories load late (as if from a server) and come in through the options prop, and the Category field only turns on once the company name is filled (disabledWhen).
 * control: readOnly = boolean
 */
import { useEffect, useState } from 'react';
import { Input, message, SchemaForm, Select } from '@/components';

const BANKS = ['Bank Satu', 'Bank Dua', 'Bank Tiga'].map((b) => ({ label: b, value: b }));

/** One value { bank, number } from two controls. id goes to the first control, so the label focuses it. */
function BankAccount({ id, value, onChange, status, disabled, options, 'aria-labelledby': labelledBy }) {
  const v = value ?? {};
  return (
    <div role="group" aria-labelledby={labelledBy} className="grid w-full gap-2 sm:grid-cols-[180px_1fr]">
      <Select id={id} aria-label="Bank" options={options} value={v.bank ?? null} status={status} disabled={disabled} placeholder="Pilih bank" onChange={(bank) => onChange?.({ ...v, bank })} />
      <Input
        id={`${id}-number`}
        aria-label="Nomor rekening"
        inputMode="numeric"
        value={v.number ?? ''}
        status={status}
        disabled={disabled}
        placeholder="Nomor rekening"
        onChange={(e) => onChange?.({ ...v, number: e.target.value.replace(/\D/g, '') })}
      />
    </div>
  );
}

const widgets = {
  bankAccount: {
    component: BankAccount,
    options: true,
    renderReadOnly: (v) => (v?.bank ? `${v.bank} · ${v.number ?? '-'}` : '-'),
  },
};

const schema = {
  columns: 2,
  sections: [
    {
      title: 'Registrasi vendor',
      fields: [
        { name: 'company', label: 'Nama perusahaan', required: true, placeholder: 'mis. PT Alfa Komputer' },
        { name: 'category', label: 'Kategori', type: 'select', optionsKey: 'categories', required: true, placeholder: 'Pilih kategori', disabledWhen: { field: 'company', empty: true }, help: 'Isi nama perusahaan dulu.' },
        { name: 'email', label: 'Email penagihan', type: 'email', required: true },
        { name: 'npwp', label: 'NPWP', required: true, rules: [{ pattern: '^\\d{15,16}$', message: 'NPWP 15 atau 16 angka' }] },
        {
          name: 'account',
          label: 'Rekening pembayaran',
          type: 'bankAccount',
          optionsKey: 'banks',
          span: 'full',
          required: true,
        },
        { name: 'agree', label: 'Pernyataan', type: 'checkbox', text: 'Data di atas benar dan dapat diperiksa', span: 'full', required: true, requiredMessage: 'Centang pernyataan ini' },
      ],
    },
  ],
};

// JSON cannot hold functions: the account check is added in code
schema.sections[0].fields[4].rules = [
  { validator: (_, v) => (v?.bank && v?.number?.length >= 8 ? Promise.resolve() : Promise.reject(new Error('Pilih bank dan isi minimal 8 angka'))) },
];

const filled = { company: 'CV Foxtrot Safety', category: 'safety', email: 'tagihan@foxtrot.example', npwp: '012345678901234', account: { bank: 'Bank Dua', number: '1234567890' }, agree: true };

export default function Demo({ readOnly = false }) {
  const [categories, setCategories] = useState(null);
  useEffect(() => {
    const t = setTimeout(
      () =>
        setCategories([
          { label: 'Alat keselamatan', value: 'safety' },
          { label: 'Perangkat IT', value: 'it' },
          { label: 'Material produksi', value: 'material' },
        ]),
      800
    );
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="max-w-3xl">
      <SchemaForm
        key={String(readOnly)}
        schema={schema}
        widgets={widgets}
        options={{ banks: BANKS, categories: categories ?? [] }}
        initialValues={readOnly ? filled : undefined}
        readOnly={readOnly}
        locale={{ submit: 'Daftarkan', reset: 'Kosongkan', yes: 'Ya', no: 'Tidak' }}
        onFinish={(v) => message.success(`Vendor ${v.company} terdaftar`)}
      />
    </div>
  );
}
