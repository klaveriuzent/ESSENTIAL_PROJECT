// HR app frame: the shared Shell from templates-shared with the HR menu, user and notifications.
import { Badge, CalendarDaysIcon, CalendarPlusIcon, ClockIcon, GaugeIcon, SettingsIcon, UsersIcon } from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { LEAVES, NOW } from './_data.js';

const pending = LEAVES.filter((l) => l.status === 'Menunggu').length;

export const HR_MENU = [
  {
    type: 'group',
    label: 'Menu utama',
    children: [
      { key: 'hr-dashboard', label: 'Dashboard', icon: <GaugeIcon /> },
      {
        key: 'leave',
        label: 'Cuti',
        icon: <CalendarDaysIcon />,
        children: [
          { key: 'leave-list', label: 'Pengajuan cuti', extra: <Badge count={pending} /> },
          { key: 'leave-new', label: 'Ajukan cuti', icon: <CalendarPlusIcon /> },
        ],
      },
      { key: 'attendance', label: 'Kehadiran', icon: <ClockIcon /> },
      { key: 'employees', label: 'Karyawan', icon: <UsersIcon /> },
    ],
  },
  {
    type: 'group',
    label: 'Lainnya',
    children: [{ key: 'settings', label: 'Pengaturan', icon: <SettingsIcon /> }],
  },
];

export const HR_NOTIFICATIONS = [
  { key: 1, type: 'warning', title: `${pending} pengajuan cuti menunggu keputusan Anda`, time: NOW - 15 * 6e4 },
  { key: 2, avatar: { name: 'Fajar Nugroho' }, title: 'Fajar Nugroho mengajukan cuti tahunan 7 hari', time: NOW - 2 * 36e5 },
  { key: 3, type: 'info', title: 'Rekap kehadiran November siap diunduh', time: NOW - 27 * 36e5, read: true },
];

/** A manager who decides leave requests (list and dashboard pages). */
export const HR_MANAGER = { name: 'Wulan Sari', description: 'Kepala Departemen' };
/** The employee filling in the leave form. */
export const HR_EMPLOYEE = { name: 'Rina Kartika', description: 'Staf Akuntansi' };

/** Shell with the HR app name, menu and notifications; other props (active, title, breadcrumb, user) pass through. */
export function HrShell(props) {
  return <Shell app="HR Portal" menu={HR_MENU} user={HR_MANAGER} notifications={HR_NOTIFICATIONS} {...props} />;
}
