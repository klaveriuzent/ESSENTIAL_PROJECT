/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames / styles mengatur bagian Statistic: root, icon dan body (variant tile), title, value, prefix, suffix, trend. formatter tetap bisa dipakai untuk menampilkan angka dengan cara sendiri.
 * description.en: classNames / styles style the Statistic parts: root, icon and body (tile variant), title, value, prefix, suffix, trend. formatter still renders the value your own way.
 */
import { Card, ClipboardListIcon, Statistic } from '@/components';

export default function Demo() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Card>
        <Statistic
          title="PO value this month"
          value={715}
          prefix="Rp"
          suffix="jt"
          trend={{ value: 12, label: 'vs last month' }}
          classNames={{ title: 'normal-case tracking-normal text-sm', value: 'text-3xl text-primary-strong dark:text-primary-light', prefix: 'text-base' }}
          styles={{ suffix: { fontWeight: 500 } }}
        />
      </Card>
      <Card>
        <Statistic
          variant="tile"
          icon={<ClipboardListIcon />}
          color="warning"
          title="Open requests"
          value={38}
          formatter={(v) => `${v} PR`}
          classNames={{ icon: 'rounded-full', trend: 'mt-2' }}
          trend={{ value: -5, good: 'down', label: 'vs last week' }}
        />
      </Card>
    </div>
  );
}
