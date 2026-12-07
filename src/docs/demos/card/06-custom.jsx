/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian di dalam kartu (root, header, title, extra, tools, body, actions, action) tanpa menyalin komponennya. Class Anda menang atas class bawaan untuk properti yang sama, misalnya p-0 menggantikan padding bawaan. Setiap bagian juga bertanda data-slot (card, card-header, card-body, ...) sehingga bisa diatur dari CSS sendiri.
 * description.en: classNames and styles style the parts inside the card (root, header, title, extra, tools, body, actions, action) without copying the component. Your classes win over the built-in ones for the same property, e.g. p-0 replaces the built-in padding. Every part also carries data-slot (card, card-header, card-body, ...) so your own CSS can reach it.
 */
import { Card, Tag } from '@/components';

export default function Demo() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card
        title="Budget Q4"
        extra={
          <Tag color="success" className="border-transparent bg-white dark:text-success-strong">
            On track
          </Tag>
        }
        className="rounded-xl"
        classNames={{
          header: 'bg-primary text-white border-transparent',
          title: 'text-lg',
          body: 'text-2xl font-semibold',
        }}
      >
        Rp 1.250.000.000
      </Card>
      <Card
        title="Pending approvals"
        variant="outlined"
        classNames={{ header: 'min-h-0 py-3', body: 'p-0' }}
        styles={{ title: { letterSpacing: '0.02em' } }}
      >
        <ul className="divide-y divide-line dark:divide-line-dark">
          <li className="px-4 py-2">PR-0012 Office chairs</li>
          <li className="px-4 py-2">PR-0013 Printer toner</li>
          <li className="px-4 py-2">PO-0451 Safety helmets</li>
        </ul>
      </Card>
    </div>
  );
}
