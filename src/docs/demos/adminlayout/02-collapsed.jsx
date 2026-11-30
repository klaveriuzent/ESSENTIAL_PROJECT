/**
 * title: Sidebar tertutup
 * title.en: Collapsed sidebar
 * description: defaultCollapsed membuat sidebar mulai dalam keadaan tertutup; ikon tetap terlihat (lebar diatur collapsedWidth di AppSidebar, default 72).
 * description.en: defaultCollapsed starts with the sidebar collapsed; the icons stay visible (the width comes from collapsedWidth on AppSidebar, default 72).
 * iframe: 380
 */
import { Database, Gauge, Settings } from 'lucide-react';
import { AdminLayout, AppHeader, AppSidebar, Card } from '@/components';

const menu = [
  { key: 'dashboard', label: 'Dashboard', icon: <Gauge /> },
  { key: 'master', label: 'Data Master', icon: <Database />, children: [{ key: 'items', label: 'Items' }] },
  { key: 'settings', label: 'Settings', icon: <Settings /> },
];

export default function Demo() {
  return (
    <AdminLayout
      defaultCollapsed
      title="Dashboard"
      header={<AppHeader user={{ name: 'Admin Demo' }} />}
      sider={<AppSidebar title="Essential Project" items={menu} defaultSelectedKeys={['dashboard']} />}
    >
      <Card title="Content">Click ☰ to expand the sidebar.</Card>
    </AdminLayout>
  );
}
