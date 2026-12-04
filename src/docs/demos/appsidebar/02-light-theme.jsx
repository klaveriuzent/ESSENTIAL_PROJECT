/**
 * title: Tema terang, logo, dan lebar
 * title.en: Light theme, logo, and width
 * description: theme="light" membuat sidebar terang (ikut gelap bila halaman memakai tema gelap). logo menerima URL gambar atau elemen. width mengatur lebar sidebar.
 * description.en: theme="light" makes the sidebar light (it turns dark when the page uses the dark theme). logo takes an image URL or an element. width sets the sidebar width.
 * iframe: 320
 */
import { AdminLayout, AppHeader, AppSidebar, BoxesIcon, GaugeIcon, SettingsIcon, UsersIcon } from '@/components';

const menu = [
  { key: 'dashboard', label: 'Dashboard', icon: <GaugeIcon /> },
  { key: 'users', label: 'Users', icon: <UsersIcon /> },
  { key: 'settings', label: 'Settings', icon: <SettingsIcon /> },
];

export default function Demo() {
  return (
    <AdminLayout
      title="Dashboard"
      header={<AppHeader />}
      sider={
        <AppSidebar
          theme="light"
          width={220}
          logo={<BoxesIcon className="size-7 text-primary dark:text-primary-light" />}
          title="Inventory"
          items={menu}
          defaultSelectedKeys={['dashboard']}
        />
      }
    />
  );
}
