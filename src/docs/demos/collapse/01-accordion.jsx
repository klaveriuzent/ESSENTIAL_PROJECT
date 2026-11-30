/**
 * title: Accordion
 * title.en: Accordion
 * description: Nama komponennya Collapse. Tambahkan accordion supaya hanya satu panel yang terbuka; membuka panel lain menutup yang sebelumnya. items berisi { key, label, children }.
 * description.en: The component is called Collapse. Add accordion so only one panel is open; opening another panel closes the previous one. items hold { key, label, children }.
 */
import { Collapse } from '@/components';

const items = [
  { key: 'pr', label: 'How do I create a purchase request?', children: 'Open Transactions → Purchase Request, click New, fill in the items, and submit it for approval.' },
  { key: 'approval', label: 'Who approves my request?', children: 'Your head of department first, then the purchasing manager for amounts above Rp 50.000.000.' },
  { key: 'vendor', label: 'Can I add a new vendor?', children: 'Yes. Purchasing staff can add vendors in Data Master → Vendors.' },
];

export default function Demo() {
  return <Collapse accordion items={items} defaultActiveKey="pr" />;
}
