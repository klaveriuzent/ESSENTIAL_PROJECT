/**
 * title: Halaman lengkap
 * title.en: Full page
 * description: Contoh lengkap: menu bisa diklik, judul dan breadcrumb ikut berubah. Tombol ☰ membuka/menutup sidebar.
 * description.en: A complete example: menu items are clickable and the title and breadcrumb follow along. The ☰ button opens/closes the sidebar.
 * iframe: 560
 */
import { useState } from 'react';
import {
  Bell, CircleCheck, ClipboardList, Database, FileChartColumn, Gauge, Hourglass, LogOut, Settings, ShoppingCart, Truck, User,
} from 'lucide-react';
import { AdminLayout, AppFooter, AppHeader, AppSidebar, Badge, Card, Statistic, findItem } from '@/components';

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
  const current = findItem(menu, selectedKey);

  return (
    <AdminLayout
      title={current.label}
      breadcrumb={[{ title: 'Home', href: '#' }, { title: current.label }]}
      header={
        <AppHeader
          menuItems={[
            { key: 'home', label: 'Home', href: '#' },
            { key: 'contact', label: 'Contact', href: '#' },
          ]}
          selectedKeys={['home']}
          actions={[{ icon: <Bell />, title: 'Notifications', badge: { count: 5 } }]}
          user={{ name: 'Admin Demo', description: 'Purchasing' }}
          userMenu={{
            items: [
              { key: 'profile', label: 'Profile', icon: <User /> },
              { type: 'divider' },
              { key: 'logout', label: 'Sign out', icon: <LogOut />, danger: true },
            ],
            onClick: ({ key }) => alert(key),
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
      <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card><Statistic title="Purchase Request" value={150} prefix={<ClipboardList className="text-primary" />} /></Card>
        <Card><Statistic title="Completed PO" value={53} suffix="%" prefix={<CircleCheck className="text-success" />} /></Card>
        <Card><Statistic title="Active Vendors" value={44} prefix={<Truck className="text-warning" />} /></Card>
        <Card><Statistic title="Pending Approval" value={12} prefix={<Hourglass className="text-danger" />} /></Card>
      </div>
      <Card title={`Page: ${current.label}`}>Page content goes here.</Card>
    </AdminLayout>
  );
}
