/**
 * title: Dasar, ikon, dan pemisah
 * title.en: Basic, icons, and separator
 * description: items berisi { title, href }; item terakhir adalah halaman sekarang dan tidak bisa diklik. title boleh berisi ikon. separator mengganti tanda pemisah, misalnya ikon panah. AdminLayout memakai komponen ini untuk prop breadcrumb.
 * description.en: items hold { title, href }; the last item is the current page and is not clickable. title can contain an icon. separator replaces the divider, e.g. with an arrow icon. AdminLayout uses this component for its breadcrumb prop.
 */
import { ChevronRight, House, ShoppingCart } from 'lucide-react';
import { Breadcrumb } from '@/components';

export default function Demo() {
  return (
    <div className="space-y-4">
      <Breadcrumb items={[{ title: 'Home', href: '#' }, { title: 'Purchase Order', href: '#' }, { title: 'PO-2026-0012' }]} />
      <Breadcrumb
        items={[
          { title: <House />, href: '#' },
          {
            title: (
              <>
                <ShoppingCart /> Transactions
              </>
            ),
            href: '#',
          },
          { title: 'Purchase Request' },
        ]}
      />
      <Breadcrumb separator={<ChevronRight />} items={[{ title: 'Settings', href: '#' }, { title: 'Users', href: '#' }, { title: 'Edit' }]} />
    </div>
  );
}
