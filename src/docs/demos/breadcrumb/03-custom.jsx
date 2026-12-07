/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian list, item, link, current (halaman sekarang), text (item tanpa link), dan separator. separator menerima teks atau elemen apa saja.
 * description.en: classNames and styles style the list, item, link, current (the current page), text (an item without a link) and separator parts. separator takes any text or element.
 */
import { Breadcrumb } from '@/components';

export default function Demo() {
  return (
    <Breadcrumb
      separator="/"
      className="rounded-md bg-page px-3 py-2 dark:bg-page-dark"
      classNames={{ link: 'text-primary-strong dark:text-primary-light', current: 'rounded bg-primary/10 px-2', separator: 'mx-2' }}
      items={[{ title: 'Home', href: '#' }, { title: 'Purchasing', href: '#' }, { title: 'Requests' }, { title: 'PR-0012' }]}
    />
  );
}
