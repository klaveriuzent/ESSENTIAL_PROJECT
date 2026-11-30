/**
 * title: Sidebar disembunyikan penuh + useAdminLayout
 * title.en: Fully hidden sidebar + useAdminLayout
 * description: collapsedWidth={0} di AppSidebar membuat sidebar hilang sepenuhnya saat ditutup. collapsed + onCollapse menjadikan statusnya controlled. Komponen di dalam AdminLayout bisa memakai useAdminLayout(), seperti tombol di kartu ini.
 * description.en: collapsedWidth={0} on AppSidebar hides the sidebar completely when collapsed. collapsed + onCollapse make the state controlled. Components inside AdminLayout can use useAdminLayout(), like the button in this card.
 * iframe: 340
 */
import { useState } from 'react';
import { Gauge, Settings } from 'lucide-react';
import { AdminLayout, AppHeader, AppSidebar, Button, Card, useAdminLayout } from '@/components';

const menu = [
  { key: 'dashboard', label: 'Dashboard', icon: <Gauge /> },
  { key: 'settings', label: 'Settings', icon: <Settings /> },
];

function SidebarStatus() {
  const { toggle, isMobile, collapsed, mobileOpen } = useAdminLayout();
  const open = isMobile ? mobileOpen : !collapsed;
  return (
    <Card title="useAdminLayout()">
      <p className="mb-3">
        Sidebar: <b>{open ? 'open' : 'closed'}</b> · Screen: <b>{isMobile ? 'mobile' : 'desktop'}</b>
      </p>
      <Button type="primary" size="small" onClick={toggle}>
        Toggle sidebar
      </Button>
    </Card>
  );
}

export default function Demo() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <AdminLayout
      collapsed={collapsed}
      onCollapse={setCollapsed}
      title="Dashboard"
      header={<AppHeader />}
      sider={<AppSidebar title="Essential Project" collapsedWidth={0} items={menu} defaultSelectedKeys={['dashboard']} />}
    >
      <SidebarStatus />
    </AdminLayout>
  );
}
