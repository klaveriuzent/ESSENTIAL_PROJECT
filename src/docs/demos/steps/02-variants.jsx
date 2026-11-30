/**
 * title: Variasi tampilan
 * title.en: Display variants
 * description: size="small" untuk versi kecil, labelPlacement="vertical" menaruh teks di bawah ikon, progressDot memakai titik, direction="vertical" untuk susunan ke bawah. status="error" menandai langkah aktif gagal; icon mengganti lingkaran angka.
 * description.en: size="small" for a compact version, labelPlacement="vertical" puts the text under the icons, progressDot uses dots, direction="vertical" stacks the steps. status="error" marks the current step as failed; icon replaces the numbered circle.
 */
import { CircleUser, CreditCard, PackageCheck } from 'lucide-react';
import { Steps } from '@/components';

const items = [
  { title: 'Request', description: 'PR created' },
  { title: 'Approval', description: 'Waiting for manager' },
  { title: 'Order', description: 'PO to vendor' },
];

export default function Demo() {
  return (
    <div className="space-y-10">
      <Steps size="small" current={1} items={items} />
      <Steps labelPlacement="vertical" current={1} items={items} />
      <Steps progressDot current={1} items={items} />
      <Steps current={1} status="error" items={[items[0], { ...items[1], description: 'Rejected: over budget' }, items[2]]} />
      <Steps
        current={1}
        items={[
          { title: 'Login', icon: <CircleUser /> },
          { title: 'Payment', icon: <CreditCard /> },
          { title: 'Done', icon: <PackageCheck /> },
        ]}
      />
      <div className="grid gap-8 sm:grid-cols-2">
        <Steps direction="vertical" current={1} items={items} />
        <Steps direction="vertical" size="small" progressDot current={2} items={items} />
      </div>
    </div>
  );
}
