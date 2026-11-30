/**
 * title: Dengan menu dropdown
 * title.en: With a dropdown menu
 * description: Item dengan menu (bentuk menu Dropdown: { items, onClick }) menampilkan daftar halaman sejenis saat kursor diarahkan, untuk pindah cepat ke halaman lain di level yang sama.
 * description.en: An item with menu (Dropdown menu shape: { items, onClick }) lists sibling pages on hover, to jump quickly between pages on the same level.
 */
import { Breadcrumb } from '@/components';

export default function Demo() {
  return (
    <Breadcrumb
      items={[
        { title: 'Home', href: '#' },
        {
          title: 'Transactions',
          menu: {
            items: [
              { key: 'pr', label: 'Purchase Request' },
              { key: 'po', label: 'Purchase Order' },
              { key: 'gr', label: 'Goods Receipt' },
            ],
            onClick: ({ key }) => alert(`Go to ${key}`),
          },
        },
        { title: 'PO-2026-0012' },
      ]}
    />
  );
}
