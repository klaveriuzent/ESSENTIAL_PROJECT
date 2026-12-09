// App frame shared by the page templates: AdminLayout with header, sidebar menu and footer.
// Copy it once into your app and give each page its menu key, title and breadcrumb.
import { useState } from 'react';
import { AdminLayout, AppFooter, ConfigProvider, AppHeader, AppSidebar, Badge, Building2Icon, ClipboardListIcon, FilePlus2Icon, GaugeIcon, LogOutIcon, NotificationCenter, SettingsIcon, ShoppingCartIcon, UserIcon, idID } from '@/components';

export const MENU = [
  {
    type: 'group',
    label: 'Menu utama',
    children: [
      { key: 'dashboard', label: 'Dashboard', icon: <GaugeIcon /> },
      {
        key: 'pr',
        label: 'Purchase Request',
        icon: <ClipboardListIcon />,
        children: [
          { key: 'pr-list', label: 'Daftar PR', extra: <Badge count={4} /> },
          { key: 'pr-new', label: 'Buat PR', icon: <FilePlus2Icon /> },
        ],
      },
      {
        key: 'po',
        label: 'Purchase Order',
        icon: <ShoppingCartIcon />,
        children: [
          { key: 'rfq', label: 'Perbandingan penawaran' },
          { key: 'po-new', label: 'Buat PO', icon: <FilePlus2Icon /> },
          { key: 'gr', label: 'Penerimaan barang', extra: <Badge count={2} /> },
        ],
      },
      { key: 'vendors', label: 'Vendor', icon: <Building2Icon /> },
    ],
  },
  {
    type: 'group',
    label: 'Lainnya',
    children: [{ key: 'settings', label: 'Pengaturan', icon: <SettingsIcon /> }],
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
 * @param {string} app           app name in the sidebar (default the purchasing app)
 * @param {object[]} menu        sidebar items (default MENU above)
 * @param {object} user          { name, description } in the header
 * @param {object[]} notifications  NotificationCenter items
 */
const USER = { name: 'Rina Kartika', description: 'Staf Purchasing' };

export function Shell({ active, title, breadcrumb = [], app = 'E-Procurement', menu = MENU, user = USER, notifications = NOTIFICATIONS, children }) {
  const [theme, setTheme] = useState(() => (typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'dark' : 'light'));
  // Indonesian component texts (field labels, amount in words, ...) for every page in the frame
  return (
    <ConfigProvider locale={idID}>
      <AdminLayout
        theme={theme}
        title={title}
        breadcrumb={[{ title: 'Beranda', href: '#' }, ...breadcrumb]}
        header={
          <AppHeader
            theme={theme}
            onThemeChange={setTheme}
            user={user}
            userMenu={{
              items: [
                { key: 'profile', label: 'Profil', icon: <UserIcon /> },
                { type: 'divider' },
                { key: 'logout', label: 'Keluar', icon: <LogOutIcon />, danger: true },
              ],
            }}
          >
            <NotificationCenter items={notifications} />
          </AppHeader>
        }
        sider={<AppSidebar title={app} items={menu} selectedKeys={[active]} />}
        footer={<AppFooter extra="Versi 1.0">© 2026 PT Contoh Sejahtera</AppFooter>}
      >
        {children}
      </AdminLayout>
    </ConfigProvider>
  );
}
