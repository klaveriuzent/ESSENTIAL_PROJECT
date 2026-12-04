/**
 * title: Klik kanan, menu terpilih, dan isi kustom
 * title.en: Right click, selectable menu, and custom content
 * description: trigger={['contextMenu']} membuka menu di posisi kursor saat klik kanan. menu.selectable menandai item yang dipilih (selectedKeys / onSelect). popupRender membungkus menu dengan isi sendiri, misalnya tombol di bawahnya.
 * description.en: trigger={['contextMenu']} opens the menu at the cursor on right click. menu.selectable marks the chosen item (selectedKeys / onSelect). popupRender wraps the menu with your own content, such as a button below it.
 */
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button, Dropdown } from '@/components';

const sortItems = [
  { key: 'newest', label: 'Newest first' },
  { key: 'oldest', label: 'Oldest first' },
  { key: 'amount', label: 'Highest amount' },
];

export default function Demo() {
  const [sort, setSort] = useState('newest');

  return (
    <div className="flex flex-wrap items-start gap-4">
      <Dropdown
        trigger={['contextMenu']}
        menu={{ items: [{ key: 'open', label: 'Open' }, { key: 'copy', label: 'Copy link' }, { type: 'divider' }, { key: 'archive', label: 'Archive', danger: true }] }}
      >
        <div className="flex h-24 w-64 items-center justify-center rounded-md border border-dashed border-line text-sm text-ink/65 dark:text-ink-dark/65 select-none">
          Right-click here
        </div>
      </Dropdown>

      <Dropdown
        trigger={['click']}
        menu={{ items: sortItems, selectable: true, selectedKeys: [sort], onSelect: ({ key }) => setSort(key) }}
        popupRender={(menuNode) => (
          <div className="rounded-md border border-line bg-surface shadow-lg dark:border-line-dark dark:bg-surface-dark [&>ul]:border-0 [&>ul]:shadow-none">
            {menuNode}
            <div className="border-t border-line p-2 dark:border-line-dark">
              <Button size="small" type="link" onClick={() => setSort('newest')}>
                Reset sorting
              </Button>
            </div>
          </div>
        )}
      >
        <Button>
          Sort: {sortItems.find((i) => i.key === sort).label} <ChevronDown />
        </Button>
      </Dropdown>
    </div>
  );
}
