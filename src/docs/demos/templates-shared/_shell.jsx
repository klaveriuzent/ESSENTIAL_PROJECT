// App frame shared by the page templates: AdminLayout with header, sidebar menu and footer.
// Copy it once into your app and give each page its menu key, title and breadcrumb.
import { useState } from 'react';
import { ClipboardList, FilePlus2, Gauge, LogOut, Settings, User } from 'lucide-react';
import { AdminLayout, AppFooter, AppHeader, AppSidebar, Badge, NotificationCenter } from '@/components';

export const MENU = [
  {
    type: 'group',
    label: 'Menu utama',
    children: [
      { key: 'dashboard', label: 'Dashboard', icon: <Gauge /> },
      {
        key: 'pr',
        label: 'Purchase Request',
        icon: <ClipboardList />,
        children: [
          { key: 'pr-list', label: 'Daftar PR', extra: <Badge count={4} /> },
          { key: 'pr-new', label: 'Buat PR', icon: <FilePlus2 /> },
        ],
      },
    ],
  },
  {
    type: 'group',
    label: 'Lainnya',
    children: [{ key: 'settings', label: 'Pengaturan', icon: <Settings /> }],
  },
];

const NOW = Date.UTC(2026, 11, 4, 2, 0, 0);
const NOTIFICATIONS = [
  { key: 1, type: 'warning', title: '2 PR mendekati batas SLA approval', time: NOW - 20 * 6e4 },
  { key: 2, avatar: { name: 'Sari Dewi' }, title: 'Sari Dewi menyetujui PR-2026-0142', time: NOW - 3 * 36e5 },
  { key: 3, type: 'info', title: 'Laporan pembelian November siap', time: NOW - 26 * 36e5, read: true },
];

/**
 * @param {string} active        key of the current menu item
 * @param {ReactNode} title      page title
 * @param {object[]} breadcrumb  trail after "Beranda"
 */
export function Shell({ active, title, breadcrumb = [], children }) {
  const [theme, setTheme] = useState(() => (document.documentElement.classList.contains('dark') ? 'dark' : 'light'));
  return (
    <AdminLayout
      theme={theme}
      title={title}
      breadcrumb={[{ title: 'Beranda', href: '#' }, ...breadcrumb]}
      header={
        <AppHeader
          theme={theme}
          onThemeChange={setTheme}
          user={{ name: 'Rina Kartika', description: 'Staf Purchasing' }}
          userMenu={{
            items: [
              { key: 'profile', label: 'Profil', icon: <User /> },
              { type: 'divider' },
              { key: 'logout', label: 'Keluar', icon: <LogOut />, danger: true },
            ],
          }}
        >
          <NotificationCenter items={NOTIFICATIONS} />
        </AppHeader>
      }
      sider={<AppSidebar title="E-Procurement" items={MENU} selectedKeys={[active]} />}
      footer={<AppFooter extra="Versi 1.0">© 2026 PT Contoh Sejahtera</AppFooter>}
    >
      {children}
    </AdminLayout>
  );
}
