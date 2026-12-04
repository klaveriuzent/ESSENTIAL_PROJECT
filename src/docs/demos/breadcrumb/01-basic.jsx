/**
 * title: Dasar, ikon, dan pemisah
 * title.en: Basic, icons, and separator
 * description: items berisi { title, href }; item terakhir adalah halaman sekarang dan tidak bisa diklik. title boleh berisi ikon. Pemisah bawaannya chevron kecil; separator menggantinya, misalnya dengan '/'. AdminLayout memakai komponen ini untuk prop breadcrumb.
 * description.en: items hold { title, href }; the last item is the current page and is not clickable. title can contain an icon. The default divider is a small chevron; separator replaces it, e.g. with '/'. AdminLayout uses this component for its breadcrumb prop.
 */
import { House, ShoppingCart } from 'lucide-react';
import { Breadcrumb } from '@/components';

export default function Demo() {
  return (
    <div className="space-y-4">
      <Breadcrumb items={[{ title: 'Home', href: '#' }, { title: 'Purchase Order', href: '#' }, { title: 'PO-2026-0012' }]} />
      <Breadcrumb
        items={[
          { title: <><House /><span className="sr-only">Home</span></>, href: '#' },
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
      <Breadcrumb separator="/" items={[{ title: 'Settings', href: '#' }, { title: 'Users', href: '#' }, { title: 'Edit' }]} />
    </div>
  );
}
