/**
 * title: Mode baca saja untuk halaman detail
 * title.en: Read-only mode for detail pages
 * description: Schema yang sama dengan readOnly menampilkan nilai sebagai teks, cocok untuk halaman detail yang dibuka approver. Pilihan tampil sebagai label (bukan kode), uang dan tanggal diformat, switch menjadi Ya / Tidak, dan bagian atau field yang tersembunyi tetap tersembunyi. Ganti mode untuk membuka form yang sama dalam keadaan bisa diubah.
 * description.en: The same schema with readOnly shows the values as text, for the detail page an approver opens. Choices show their label (not the code), money and dates are formatted, a switch becomes Yes / No, and hidden sections or fields stay hidden. Switch the mode to open the same form for editing.
 * control: mode = readOnly* | edit
 */
import { SchemaForm } from '@/components';
import { MASTER, PR_SCHEMA } from './_schema.js';

const values = {
  title: 'Mesin pengemas untuk lini 2',
  type: 'capex',
  needBy: '2026-03-14',
  costCenter: 'CC-204',
  vendor: 'V-003',
  assetClass: 'Mesin produksi',
  usefulLife: 8,
  amount: 185000000,
  urgent: true,
  justification: 'Mesin lama sering berhenti dan menahan target produksi bulan depan.\nDua penawaran sudah dibandingkan.',
  quotes: [
    { uid: 'q1', name: 'penawaran-bravo-teknik.pdf', status: 'done' },
    { uid: 'q2', name: 'spesifikasi-material-a.xlsx', status: 'done' },
  ],
};

const locale = { yes: 'Ya', no: 'Tidak', submit: 'Simpan', reset: 'Kosongkan', upload: 'Lampirkan file' };

export default function Demo({ mode = 'readOnly' }) {
  return (
    <div className="max-w-3xl">
      {/* key: each mode starts from the saved values */}
      <SchemaForm key={mode} schema={PR_SCHEMA} options={MASTER} initialValues={values} readOnly={mode === 'readOnly'} locale={locale} />
    </div>
  );
}
