/**
 * title: Tema gelap
 * title.en: Dark theme
 * description: theme="dark" mengubah seluruh halaman menjadi gelap.
 * description.en: theme="dark" turns the whole page dark.
 * iframe: 380
 */
import { AdminLayout, AppFooter, AppHeader, AppSidebar, Card, GaugeIcon, SettingsIcon } from '@/components';

const menu = [
  { key: 'dashboard', label: 'Dashboard', icon: <GaugeIcon /> },
  { key: 'settings', label: 'Settings', icon: <SettingsIcon /> },
];

export default function Demo() {
  return (
    <AdminLayout
      theme="dark"
      title="Dashboard"
      breadcrumb={[{ title: 'Home', href: '#' }, { title: 'Dashboard' }]}
      header={<AppHeader user={{ name: 'Admin Demo' }} />}
      sider={<AppSidebar title="Essential Project" items={menu} defaultSelectedKeys={['dashboard']} />}
      footer={<AppFooter>© 2026 Essential Project.</AppFooter>}
    >
      <Card title="Content">Every component adapts to the dark theme automatically.</Card>
    </AdminLayout>
  );
}
