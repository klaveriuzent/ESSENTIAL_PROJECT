/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames / styles mengatur bagian Timeline: item, dot, tail (garis penghubung), label, content. Setiap item juga bisa diberi className / style sendiri, dot berupa ikon apa saja, dan color berupa warna CSS apa saja.
 * description.en: classNames / styles style the Timeline parts: item, dot, tail (the connecting line), label, content. Each item can also take its own className / style, any icon as dot, and any CSS color as color.
 */
import { CircleCheckIcon, ClockIcon, Timeline } from '@/components';

export default function Demo() {
  return (
    <Timeline
      variant="classic"
      classNames={{ content: 'font-medium', label: 'text-xs', tail: 'bg-primary/30 dark:bg-primary/40' }}
      styles={{ item: { paddingBottom: 28 } }}
      items={[
        { label: '08:10', content: 'PR-0012 office chairs created', color: 'green' },
        { label: '09:45', content: 'Approved by department head', color: '#0d9488', dot: <CircleCheckIcon /> },
        {
          label: '11:20',
          content: 'Waiting for finance approval',
          color: 'orange',
          dot: <ClockIcon />,
          className: 'rounded-md bg-warning/10 px-2 py-1',
        },
      ]}
    />
  );
}
