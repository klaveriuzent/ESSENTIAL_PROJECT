// Sales app frame: the shared Shell with the sales menu, user and notifications, in Indonesian (idID).
// Copy it once into your app and give each page its menu key, title and breadcrumb.
import { Badge, ChartColumnIcon, ConfigProvider, FilePlus2Icon, FileTextIcon, GaugeIcon, SettingsIcon, SquareKanbanIcon, UsersIcon, idID } from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { NOW } from '../templates-shared/_data.js';

export const SALES_MENU = [
  {
    type: 'group',
    label: 'Menu utama',
    children: [
      { key: 'dashboard', label: 'Dashboard', icon: <GaugeIcon /> },
      { key: 'pipeline', label: 'Pipeline', icon: <SquareKanbanIcon />, extra: <Badge count={6} /> },
      {
        key: 'quotation',
        label: 'Penawaran',
        icon: <FileTextIcon />,
        children: [
          { key: 'quotation-list', label: 'Daftar penawaran' },
          { key: 'quotation-new', label: 'Buat penawaran', icon: <FilePlus2Icon /> },
        ],
      },
      { key: 'customers', label: 'Pelanggan', icon: <UsersIcon /> },
    ],
  },
  {
    type: 'group',
    label: 'Lainnya',
    children: [
      { key: 'reports', label: 'Laporan', icon: <ChartColumnIcon /> },
      { key: 'settings', label: 'Pengaturan', icon: <SettingsIcon /> },
    ],
  },
];

export const SALES_USER = { name: 'Dimas Saputra', description: 'Account Manager · Kantor Pusat' };

export const SALES_NOTIFICATIONS = [
  { key: 1, type: 'warning', title: '3 deal melewati perkiraan tanggal closing', time: NOW - 35 * 6e4 },
  { key: 2, avatar: { name: 'Hendra Wijaya' }, title: 'Hendra Wijaya menyetujui diskon QUO-2026-0086', time: NOW - 4 * 36e5 },
  { key: 3, type: 'info', title: 'Laporan penjualan November siap', time: NOW - 30 * 36e5, read: true },
];

/** Shell with the sales defaults; pass active, title and breadcrumb like the other templates. */
export function SalesShell(props) {
  return (
    <ConfigProvider locale={idID}>
      <Shell app="Sales CRM" menu={SALES_MENU} user={SALES_USER} notifications={SALES_NOTIFICATIONS} {...props} />
    </ConfigProvider>
  );
}
