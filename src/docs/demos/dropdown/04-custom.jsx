/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur pemicu (root) dan bagian di menu yang muncul: popup, arrow, menu, item, label, extra, divider, group, dan group-title. classNames.popup (atau popupClassName) masuk ke kotak yang muncul di atas halaman.
 * description.en: classNames and styles style the trigger (root) and the parts of the popup menu: popup, arrow, menu, item, label, extra, divider, group and group-title. classNames.popup (or popupClassName) lands on the box shown over the page.
 */
import { Button, Dropdown } from '@/components';

const menu = {
  items: [
    { key: 'edit', label: 'Edit request', extra: 'E' },
    { key: 'copy', label: 'Duplicate', extra: 'D' },
    { type: 'divider' },
    {
      type: 'group',
      label: 'Export',
      children: [
        { key: 'pdf', label: 'PDF' },
        { key: 'xlsx', label: 'Excel' },
      ],
    },
  ],
};

export default function Demo() {
  return (
    <Dropdown
      menu={menu}
      trigger={['click']}
      arrow
      classNames={{ menu: 'min-w-56 rounded-xl p-2', item: 'rounded-lg py-2', extra: 'font-mono', 'group-title': 'font-semibold uppercase' }}
      styles={{ divider: { margin: '6px 0' } }}
    >
      <Button>Actions</Button>
    </Dropdown>
  );
}
