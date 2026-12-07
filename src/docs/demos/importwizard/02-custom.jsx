/**
 * title: Atur tampilan langkah dan kotak unggah
 * title.en: Style the steps and the upload box
 * description: classNames dan styles mengatur bagian wizard: steps, body (isi setiap langkah), dropzone, table (pemetaan kolom), field (baris pemetaan), grid (EditableGrid di langkah Periksa), footer, error, result. Class Anda menang atas class bawaan, misalnya min-h-28 memendekkan kotak unggah.
 * description.en: classNames and styles style the wizard's parts: steps, body (each step's content), dropzone, table (column mapping), field (a mapping row), grid (the EditableGrid in the Review step), footer, error, result. Your classes win over the built-in ones, e.g. min-h-28 makes the upload box shorter.
 */
import { ImportWizard, message } from '@/components';
import { VENDOR_FIELDS } from './_sample.js';

export default function Demo() {
  return (
    <ImportWizard
      fields={VENDOR_FIELDS}
      onImport={(rows) => message.success(`${rows.length} vendor diimpor`)}
      locale={{ steps: ['Unggah', 'Petakan kolom', 'Periksa', 'Impor'], stepLabel: (n) => `Langkah ${n}` }}
      className="gap-4"
      classNames={{
        steps: 'rounded-lg border border-line p-3 dark:border-line-dark',
        dropzone: 'min-h-28 rounded-xl border-primary/40 bg-primary/[0.03]',
        footer: 'justify-between',
        field: 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]',
      }}
      styles={{ result: { borderStyle: 'dashed' } }}
    />
  );
}
