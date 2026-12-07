/**
 * title: Titik sendiri dan gaya per bagian
 * title.en: Own dots and per-part styles
 * description: progressDot bisa berupa fungsi (dot, { index, status, title, description }) untuk menggambar titik sendiri. classNames mengatur bagian seperti item, icon, title, description, dan connector (garis penghubung); tiap langkah juga menerima className dan style sendiri.
 * description.en: progressDot can be a function (dot, { index, status, title, description }) that draws each dot. classNames styles parts such as item, icon, title, description and connector (the joining line); each step also takes its own className and style.
 */
import { Steps } from '@/components';

const items = [
  { title: 'Request', description: 'Office chairs' },
  { title: 'Approval', description: 'Manager' },
  { title: 'Order', description: 'CV Beta Mandiri', className: 'rounded-md bg-warning/10 dark:bg-warning/15' },
  { title: 'Received' },
];

export default function Demo() {
  return (
    <div className="space-y-8">
      <Steps
        current={1}
        items={items}
        progressDot={(dot, { status }) => (status === 'process' ? <span className="block size-3 animate-pulse rounded-full bg-primary ring-4 ring-primary/20" /> : dot)}
      />
      <Steps
        type="numbered"
        current={2}
        items={items}
        classNames={{ title: 'font-semibold', connector: 'h-0.5', description: 'text-xs' }}
        styles={{ icon: { transform: 'scale(0.9)' } }}
      />
    </div>
  );
}
