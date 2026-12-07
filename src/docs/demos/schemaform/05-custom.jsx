/**
 * title: Atur tampilan bagian dan field
 * title.en: Style the sections and fields
 * description: classNames dan styles mengatur bagian form: section, title, description, grid, field, actions (dan label / value di mode readOnly). itemClassNames diteruskan ke Form sehingga label, kontrol, dan pesan setiap Form.Item bisa diatur sekaligus. Aturan, kondisi, dan validasi tetap jalan.
 * description.en: classNames and styles style the form's parts: section, title, description, grid, field, actions (and label / value in readOnly mode). itemClassNames is passed to the Form, so the label, control and messages of every Form.Item can be styled at once. Rules, conditions and validation keep working.
 */
import { message, SchemaForm } from '@/components';

const schema = {
  sections: [
    {
      title: 'Permintaan barang',
      description: 'Isi barang yang dibutuhkan dan jumlahnya.',
      columns: 2,
      fields: [
        { name: 'item', label: 'Barang', type: 'select', required: true, options: ['Office chairs', 'Printer toner', 'Safety helmets'] },
        { name: 'qty', label: 'Jumlah', type: 'number', required: true },
        { name: 'needBy', label: 'Dibutuhkan tanggal', type: 'date' },
        { name: 'urgent', label: 'Mendesak', type: 'switch' },
        { name: 'reason', label: 'Alasan mendesak', type: 'textarea', span: 2, visibleWhen: { field: 'urgent', truthy: true }, required: true },
      ],
    },
  ],
};

export default function Demo() {
  return (
    <SchemaForm
      schema={schema}
      layout="vertical"
      locale={{ submit: 'Kirim', reset: 'Kosongkan' }}
      onFinish={() => message.success('Permintaan terkirim')}
      classNames={{
        section: 'rounded-xl border border-line p-4 dark:border-line-dark',
        title: 'text-sm tracking-wide text-primary-strong uppercase dark:text-primary-light',
        actions: 'justify-end pt-4',
      }}
      itemClassNames={{ label: 'font-medium' }}
    />
  );
}
