// Sidebar menu, user and notifications of the warehouse app, handed to the shared Shell frame:
// <Shell app={WH_APP} menu={WH_MENU} user={WH_USER} notifications={WH_NOTIFICATIONS} ...>
import { ArrowLeftRightIcon, Badge, BoxesIcon, ClipboardCheckIcon, GaugeIcon, PackagePlusIcon, SettingsIcon } from '@/components';
import { NOW } from './_data.js';

export const WH_APP = 'Inventory';

export const WH_MENU = [
  {
    type: 'group',
    label: 'Gudang',
    children: [
      { key: 'wh-dashboard', label: 'Dashboard', icon: <GaugeIcon /> },
      { key: 'wh-stock', label: 'Stok barang', icon: <BoxesIcon />, extra: <Badge count={13} /> },
      { key: 'wh-opname', label: 'Stock opname', icon: <ClipboardCheckIcon /> },
      { key: 'wh-transfer', label: 'Transfer gudang', icon: <ArrowLeftRightIcon /> },
      { key: 'wh-receipt', label: 'Penerimaan barang', icon: <PackagePlusIcon /> },
    ],
  },
  {
    type: 'group',
    label: 'Lainnya',
    children: [{ key: 'wh-settings', label: 'Pengaturan', icon: <SettingsIcon /> }],
  },
];

export const WH_USER = { name: 'Dimas Wicaksono', description: 'Kepala Gudang Pusat' };

export const WH_NOTIFICATIONS = [
  { key: 1, type: 'warning', title: '13 barang di bawah stok minimum atau habis', time: NOW - 35 * 6e4 },
  { key: 2, avatar: { name: 'Lina Marlina' }, title: 'Lina Marlina menerima TRF-2026-0085 di Gudang Cabang Jakarta', time: NOW - 4 * 36e5 },
  { key: 3, type: 'info', title: 'Jadwal stock opname Rak B: 5 Des 2026', time: NOW - 28 * 36e5, read: true },
];
