/**
 * title: Di dalam Card (kotak dashboard)
 * title.en: Inside a Card (dashboard tiles)
 * description: Untuk kotak angka di dashboard, taruh Statistic di dalam Card. prefix/suffix bisa berisi teks atau ikon; valueStyle mengubah warna angka.
 * description.en: For dashboard number tiles, put a Statistic inside a Card. prefix/suffix can hold text or an icon; valueStyle changes the value color.
 */
import { ArrowDown, ArrowUp, ClipboardList, Hourglass } from 'lucide-react';
import { Card, Statistic } from '@/components';

export default function Demo() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Card>
        <Statistic title="Purchase Request" value={150} prefix={<ClipboardList className="text-primary dark:text-primary-light" />} />
      </Card>
      <Card>
        <Statistic title="Completed PO" value={53.2} precision={1} suffix="%" valueStyle={{ color: 'var(--fg-success)' }} prefix={<ArrowUp />} />
      </Card>
      <Card>
        <Statistic title="Rejected PO" value={4.7} precision={1} suffix="%" valueStyle={{ color: 'var(--fg-danger)' }} prefix={<ArrowDown />} />
      </Card>
      <Card>
        <Statistic title="Pending Approval" value={12} prefix={<Hourglass className="text-warning" />} />
      </Card>
    </div>
  );
}
