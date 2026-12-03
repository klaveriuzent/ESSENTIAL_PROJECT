/**
 * title: Halaman lengkap
 * title.en: Full page
 * description: Contoh aplikasi lengkap: setiap menu membuka halaman contoh yang berbeda (dashboard dengan grafik, tabel dengan pencarian dan Modal, Drawer detail vendor, form PR dengan Steps, tab PO dengan Progress dan Popconfirm, laporan, pengaturan). Saat halaman dibuka, di-reload, atau berpindah menu, AdminLayout loading menampilkan garis LoadingBar di paling atas sementara isi halaman memakai Skeleton sampai datanya siap. Judul dan breadcrumb ikut berubah; tombol ☰ membuka/menutup sidebar, dan tombol bulan/matahari di header mengganti mode gelap lewat theme. Isi tiap halaman ada di _pages.jsx (tab tersendiri di Lihat kode).
 * description.en: A complete sample app: every menu item opens a different sample page (a dashboard with charts, a table with search and a Modal, a vendor detail Drawer, a request form with Steps, PO tabs with Progress and Popconfirm, reports, settings). When the page opens, is reloaded, or the menu changes, AdminLayout's loading shows a LoadingBar line at the very top while the content uses Skeleton until the data is ready. The title and breadcrumb follow along; the ☰ button opens/closes the sidebar, and the moon / sun button in the header switches dark mode through theme. The pages live in _pages.jsx (its own tab under Show code).
 * iframe: 640
 */
import { useEffect, useState } from 'react';
import { Bell, Database, FileChartColumn, Gauge, LogOut, Settings, ShoppingCart, User } from 'lucide-react';
import { AdminLayout, AppFooter, AppHeader, AppSidebar, Badge, findItem, findParentKeys } from '@/components';
import { PAGES, PageSkeleton } from './_pages.jsx';

const menu = [
  {
    type: 'group',
    label: 'Main menu',
    children: [
      { key: 'dashboard', label: 'Dashboard', icon: <Gauge /> },
      {
        key: 'master', label: 'Data Master', icon: <Database />,
        children: [
          { key: 'items', label: 'Items' },
          { key: 'vendors', label: 'Vendors' },
        ],
      },
      {
        key: 'transactions', label: 'Transactions', icon: <ShoppingCart />,
        children: [
          { key: 'pr', label: 'Purchase Request' },
          { key: 'po', label: 'Purchase Order', extra: <Badge count={3} /> },
        ],
      },
    ],
  },
  {
    type: 'group',
    label: 'Others',
    children: [
      { key: 'reports', label: 'Reports', icon: <FileChartColumn /> },
      { key: 'settings', label: 'Settings', icon: <Settings /> },
    ],
  },
];

export default function Demo() {
  const [selectedKey, setSelectedKey] = useState('dashboard');
  // light / dark: AppHeader shows the button, AdminLayout applies it to the whole page
  const [theme, setTheme] = useState(() => (document.documentElement.classList.contains('dark') ? 'dark' : 'light'));
  const current = findItem(menu, selectedKey);
  const parent = findParentKeys(menu, selectedKey).map((k) => findItem(menu, k).label);
  const Page = PAGES[selectedKey];

  // Pretend each page fetches its data (on first load, after Reload, and on every menu change):
  // the LoadingBar runs along the top and the content shows a skeleton until the data is there.
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 1200);
    return () => clearTimeout(t);
  }, [selectedKey]);

  return (
    <AdminLayout
      theme={theme}
      loading={loading}
      title={current.label}
      breadcrumb={[{ title: 'Home', href: '#' }, ...parent.map((title) => ({ title })), { title: current.label }]}
      header={
        <AppHeader
          menuItems={[
            { key: 'home', label: 'Home', href: '#' },
            { key: 'contact', label: 'Contact', href: '#' },
          ]}
          selectedKeys={['home']}
          actions={[{ icon: <Bell />, title: 'Notifications', badge: { count: 5 } }]}
          theme={theme}
          onThemeChange={setTheme}
          user={{ name: 'Admin Demo', description: 'Purchasing' }}
          userMenu={{
            items: [
              { key: 'profile', label: 'Profile', icon: <User /> },
              { type: 'divider' },
              { key: 'logout', label: 'Sign out', icon: <LogOut />, danger: true },
            ],
            onClick: ({ key }) => (key === 'profile' ? setSelectedKey('settings') : alert(key)),
          }}
        />
      }
      sider={
        <AppSidebar
          title="Essential Project"
          items={menu}
          selectedKeys={[selectedKey]}
          onSelect={({ key }) => setSelectedKey(key)}
        />
      }
      footer={<AppFooter extra="Version 0.1"><strong>© 2026 Essential Project.</strong></AppFooter>}
    >
      {loading ? <PageSkeleton page={selectedKey} /> : <Page />}
    </AdminLayout>
  );
}
