/**
 * title: Isi link menu dan gaya per bagian
 * title.en: Menu link content and per-part styles
 * description: menuItemRender mengisi tiap link menuItems dan menerima { active }. classNames mengatur bagian header: toggle, menu, menu-item, actions, action, dan user.
 * description.en: menuItemRender fills each menuItems link and gets { active }. classNames styles the header parts: toggle, menu, menu-item, actions, action and user.
 * iframe: 260
 */
import { AdminLayout, AppHeader, BellIcon, Card } from '@/components';

export default function Demo() {
  return (
    <AdminLayout
      title="Reports"
      header={
        <AppHeader
          menuItems={[
            { key: 'home', label: 'Home' },
            { key: 'reports', label: 'Reports' },
          ]}
          selectedKeys={['reports']}
          menuItemRender={(item, { active }) => (active ? <span className="border-b-2 border-primary pb-1">{item.label}</span> : item.label)}
          actions={[{ key: 'bell', icon: <BellIcon />, title: 'Notifications', badge: { count: 3 } }]}
          user={{ name: 'Admin Demo' }}
          classNames={{ root: 'bg-primary/5', action: 'rounded-full', user: 'rounded-full' }}
        />
      }
    >
      <Card title="Content">The current link is underlined by menuItemRender.</Card>
    </AdminLayout>
  );
}
