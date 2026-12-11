/**
 * title: Baris kedua (subHeader)
 * title.en: Second row (subHeader)
 * description: subHeader menambah baris di bawah header untuk isi apa saja: di sini Breadcrumb dengan tombol di kanannya; bisa juga judul halaman, Tabs, atau filter. Baris itu ikut menempel di atas bersama header saat halaman digulir, dan baris utama tetap sejajar dengan logo sidebar. Bagiannya bisa diatur lewat classNames.bar dan classNames.sub.
 * description.en: subHeader adds a row under the header for anything: here a Breadcrumb with buttons on its right; it can also hold the page title, Tabs or filters. The row stays in view with the header while the page scrolls, and the main row stays level with the sidebar brand. Style its parts with classNames.bar and classNames.sub.
 * iframe: 360
 */
import { AdminLayout, AppHeader, AppSidebar, BellIcon, Breadcrumb, Button, Card, HouseIcon, PlusIcon } from '@/components';

export default function Demo() {
  return (
    <AdminLayout
      sider={<AppSidebar title="Portal" items={[{ key: 'home', label: 'Beranda', icon: <HouseIcon /> }]} defaultSelectedKeys={['home']} />}
      header={
        <AppHeader
          actions={[{ key: 'bell', icon: <BellIcon />, title: 'Notifikasi', badge: { count: 3 } }]}
          user={{ name: 'Admin Demo', description: 'Purchasing' }}
          subHeader={
            <>
              <Breadcrumb items={[{ title: 'Beranda', href: '#' }, { title: 'Pembelian', href: '#' }, { title: 'Permintaan barang' }]} />
              <span className="ms-auto flex gap-2">
                <Button size="small">Ekspor</Button>
                <Button size="small" type="primary" icon={<PlusIcon />}>
                  Buat permintaan
                </Button>
              </span>
            </>
          }
        />
      }
    >
      <Card title="Permintaan barang">Isi halaman. Gulir halaman: header dan baris breadcrumb tetap di atas.</Card>
    </AdminLayout>
  );
}
