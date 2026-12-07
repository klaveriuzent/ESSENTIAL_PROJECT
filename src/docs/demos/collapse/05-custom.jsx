/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian item, header, icon, label, extra, panel, dan content. Tiap panel juga menerima className, style, classNames, dan styles sendiri yang ditumpuk di atas milik Collapse. expandIcon dan expandIconPosition mengganti panah dan posisinya.
 * description.en: classNames and styles style the item, header, icon, label, extra, panel and content parts. Each panel also takes its own className, style, classNames and styles, layered over the Collapse ones. expandIcon and expandIconPosition replace the arrow and its position.
 */
import { Collapse, MinusIcon, PlusIcon, Tag } from '@/components';

const items = [
  { key: 'ship', label: 'Shipping address', children: 'Jl. Contoh No. 1, Jakarta', extra: <Tag>Required</Tag> },
  { key: 'pay', label: 'Payment terms', children: '30 days after the invoice' },
  {
    key: 'note',
    label: 'Notes for the vendor',
    children: 'Deliver the safety helmets before the 15th.',
    className: 'border-warning/50',
    classNames: { header: 'bg-warning/10' },
  },
];

export default function Demo() {
  return (
    <Collapse
      defaultActiveKey={['ship']}
      items={items}
      expandIconPosition="end"
      expandIcon={({ isActive }) => (isActive ? <MinusIcon className="size-4" /> : <PlusIcon className="size-4" />)}
      classNames={{ item: 'rounded-xl', label: 'font-medium', content: 'text-ink/75 dark:text-ink-dark/75' }}
    />
  );
}
