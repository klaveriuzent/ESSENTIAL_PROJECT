/**
 * title: Panel terpisah
 * title.en: Separated panels
 * description: variant="separated" (bawaan) menjadikan setiap panel kartu tersendiri dengan jarak di antaranya; panel yang terbuka diberi garis primary yang lembut. Cocok untuk FAQ atau daftar pengaturan. joined menyatukan semua panel dalam satu kotak bergaris. accordion, expandIconPosition, dan extra tetap berlaku.
 * description.en: variant="separated" (the default) turns every panel into its own card with a gap between them; the open panel gets a soft primary outline. Good for FAQs or settings lists. joined puts all panels in one box with lines between them. accordion, expandIconPosition, and extra still apply.
 * control: variant = separated* | joined
 * control: accordion = boolean
 */
import { Collapse } from '@/components';

const items = [
  { key: '1', label: 'How long does approval take?', children: 'Usually one working day per approval level. Urgent requests are reviewed the same day.' },
  { key: '2', label: 'Can I change a request after submitting it?', children: 'Yes, until the first approver acts on it. After that, ask the approver to send it back for revision.' },
  { key: '3', label: 'Who chooses the vendor?', children: 'Purchasing compares at least three quotations and picks the vendor; you may suggest one in the notes.' },
];

export default function Demo({ variant = 'separated', accordion = false }) {
  return <Collapse variant={variant} accordion={accordion} defaultActiveKey={['1']} expandIconPosition="end" items={items} className="max-w-2xl" />;
}
