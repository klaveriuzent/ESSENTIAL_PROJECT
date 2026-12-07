/**
 * title: Isi menu sendiri dan gaya per bagian
 * title.en: Own menu content and per-part styles
 * description: menuItemRender mengisi teks tiap menu di samping ikonnya; ia menerima item dan { active, open, collapsed, level }. Link, tombol panah keyboard, dan klik tetap berjalan seperti biasa. classNames mengatur bagian seperti menu-item, icon, group-title, atau brand.
 * description.en: menuItemRender fills the text of each menu item next to its icon; it gets the item and { active, open, collapsed, level }. The link, arrow keys and clicks keep working as usual. classNames styles parts such as menu-item, icon, group-title or brand.
 * iframe: 360
 */
import { AdminLayout, AppHeader, AppSidebar, Badge, Card, FileTextIcon, GaugeIcon, TruckIcon } from '@/components';

const counts = { pr: 4, delivery: 12 };

const menu = [
  { key: 'dashboard', label: 'Dashboard', icon: <GaugeIcon /> },
  {
    type: 'group',
    label: 'Purchasing',
    children: [
      { key: 'pr', label: 'Purchase requests', icon: <FileTextIcon /> },
      { key: 'delivery', label: 'Deliveries', icon: <TruckIcon /> },
    ],
  },
];

export default function Demo() {
  return (
    <AdminLayout
      title="Dashboard"
      header={<AppHeader />}
      sider={
        <AppSidebar
          title="CV Beta Mandiri"
          items={menu}
          defaultSelectedKeys={['dashboard']}
          menuItemRender={(item, { active }) => (
            <span className="flex items-center gap-2">
              {item.label}
              {counts[item.key] && !active && <Badge count={counts[item.key]} />}
            </span>
          )}
          classNames={{ 'group-title': 'normal-case tracking-normal', icon: 'text-primary-light', brand: 'border-b border-white/10' }}
        />
      }
    >
      <Card title="Content">The badges next to the menu text come from menuItemRender.</Card>
    </AdminLayout>
  );
}
