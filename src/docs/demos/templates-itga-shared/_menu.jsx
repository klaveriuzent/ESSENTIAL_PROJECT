// Sidebar menu, user and notifications of the IT & GA app, on top of the shared frame (templates-shared/_shell.jsx).
import { CalendarDays, Gauge, Headset, Laptop, Settings, Ticket } from 'lucide-react';
import { Badge } from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { HOUR, NOW } from './_data.js';

export const ITGA_MENU = [
  {
    type: 'group',
    label: 'Layanan IT',
    children: [
      { key: 'dashboard', label: 'Ringkasan', icon: <Gauge /> },
      {
        key: 'tickets',
        label: 'Tiket helpdesk',
        icon: <Headset />,
        children: [
          { key: 'ticket-list', label: 'Semua tiket', extra: <Badge count={7} /> },
          { key: 'ticket-mine', label: 'Tiket saya', icon: <Ticket /> },
        ],
      },
      { key: 'assets', label: 'Aset IT', icon: <Laptop /> },
    ],
  },
  {
    type: 'group',
    label: 'General Affairs',
    children: [{ key: 'booking', label: 'Booking ruang & alat', icon: <CalendarDays /> }],
  },
  {
    type: 'group',
    label: 'Lainnya',
    children: [{ key: 'settings', label: 'Pengaturan', icon: <Settings /> }],
  },
];

export const ITGA_USER = { name: 'Dimas Prakoso', description: 'IT Support · Kantor Pusat' };

export const ITGA_NOTIFICATIONS = [
  { key: 1, type: 'error', title: 'TK-2612-0510 (Kritis) lewat SLA', time: NOW - 15 * 6e4 },
  { key: 2, avatar: { name: 'Sari Dewi' }, title: 'Sari Dewi membalas tiket TK-2612-0507', time: NOW - 2 * HOUR },
  { key: 3, type: 'info', title: 'Ruang Rapat Besar dipesan untuk Town hall Desember', time: NOW - 20 * HOUR, read: true },
];

/** The shared frame with the IT & GA app name, menu, user and notifications. */
export function ItgaShell(props) {
  return <Shell app="Service Desk" menu={ITGA_MENU} user={ITGA_USER} notifications={ITGA_NOTIFICATIONS} {...props} />;
}
