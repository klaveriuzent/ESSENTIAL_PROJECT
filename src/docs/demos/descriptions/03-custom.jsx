/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames / styles mengatur bagian Descriptions (header, title, extra, view, row, item, label, content). labelWidth membuat semua label selebar yang sama pada layout horizontal. Setiap item juga bisa diberi className / style dan classNames / styles sendiri, mis. untuk menyorot total.
 * description.en: classNames / styles style the Descriptions parts (header, title, extra, view, row, item, label, content). labelWidth gives every label the same width in the horizontal layout. Each item can also take its own className / style and classNames / styles, e.g. to highlight the total.
 */
import { Descriptions, Tag } from '@/components';

const items = [
  { label: 'PO Number', children: 'PO-2026-0451' },
  { label: 'Vendor', children: 'CV Beta Mandiri' },
  { label: 'Items', children: 'Safety helmets (40), printer toner (12)' },
  { label: 'Status', children: <Tag color="processing">Waiting approval</Tag> },
  {
    label: 'Total',
    children: 'Rp 18.400.000',
    className: 'bg-primary/5',
    classNames: {
      label: 'text-primary-strong dark:text-primary-light',
      content: 'text-base text-primary-strong dark:text-primary-light',
    },
  },
];

export default function Demo() {
  return (
    <Descriptions
      bordered
      column={1}
      title="Purchase Order"
      extra={<Tag color="success">Budget OK</Tag>}
      items={items}
      labelWidth={160}
      classNames={{ title: 'text-lg', view: 'rounded-xl', row: 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]' }}
      styles={{ label: { letterSpacing: '0.04em' } }}
    />
  );
}
