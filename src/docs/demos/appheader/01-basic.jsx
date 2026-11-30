/**
 * title: Dasar
 * title.en: Basic
 * description: menuItems di kiri (selectedKeys menandai halaman sekarang), tombol layar penuh, dan menu user di kanan. userMenu berbentuk { items, onClick }. Klik nama user untuk membukanya.
 * description.en: menuItems on the left (selectedKeys marks the current page), the fullscreen button, and the user menu on the right. userMenu takes { items, onClick }. Click the user name to open it.
 * iframe: 340
 */
import { LogOut, Settings, User } from 'lucide-react';
import { AdminLayout, AppHeader } from '@/components';

export default function Demo() {
  return (
    <AdminLayout
      header={
        <AppHeader
          menuItems={[
            { key: 'home', label: 'Home', href: '#' },
            { key: 'reports', label: 'Reports', href: '#' },
            { key: 'contact', label: 'Contact', href: '#' },
          ]}
          selectedKeys={['home']}
          user={{ name: 'Admin Demo', description: 'Purchasing' }}
          userMenu={{
            items: [
              { key: 'profile', label: 'Profile', icon: <User /> },
              { key: 'settings', label: 'Settings', icon: <Settings /> },
              { type: 'divider' },
              { key: 'logout', label: 'Sign out', icon: <LogOut />, danger: true },
            ],
            onClick: ({ key }) => alert(`Clicked: ${key}`),
          }}
        />
      }
    />
  );
}
