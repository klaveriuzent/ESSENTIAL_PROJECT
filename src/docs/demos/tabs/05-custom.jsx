/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian Tabs (root, nav, list, item, tab, indicator, extra, add, remove, panels, panel). Tab aktif membawa aria-selected dan data-active, jadi cukup tulis class seperti aria-selected:text-danger. tabRender mengganti isi tombol tab (misalnya label dengan angka), indicator mengatur panjang garis aktif, dan tiap item bisa punya className / classNames sendiri.
 * description.en: classNames and styles style the parts of Tabs (root, nav, list, item, tab, indicator, extra, add, remove, panels, panel). The active tab carries aria-selected and data-active, so a class like aria-selected:text-danger is enough. tabRender replaces the content of a tab button (e.g. a label with a count), indicator sets the length of the active line, and each item can have its own className / classNames.
 */
import { Badge, Tabs } from '@/components';

const items = [
  { key: 'all', label: 'All', count: 57, children: 'All purchase orders.' },
  { key: 'pending', label: 'Pending', count: 14, children: 'Orders waiting for approval.' },
  { key: 'rejected', label: 'Rejected', count: 12, children: 'Rejected orders.', classNames: { panel: 'text-danger' } },
];

export default function Demo() {
  return (
    <Tabs
      type="line"
      items={items}
      indicator={{ size: 24, align: 'center' }}
      tabRender={(item, { active }) => (
        <>
          {item.label}
          <Badge count={item.count} color={active ? 'primary' : 'secondary'} showZero />
        </>
      )}
      classNames={{
        tab: 'font-medium aria-selected:text-ink dark:aria-selected:text-ink-dark',
        indicator: 'h-1 rounded-full',
        panel: 'rounded-md bg-page p-4 dark:bg-page-dark',
      }}
    />
  );
}
