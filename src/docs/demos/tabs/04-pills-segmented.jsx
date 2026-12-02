/**
 * title: Pills dan segmented
 * title.en: Pills and segmented
 * description: type="pills" (bawaan) menandai tab aktif dengan latar membulat tanpa garis bawah. type="segmented" menaruh semua tab dalam satu jalur abu, tab aktif menjadi tombol putih yang terangkat; cocok untuk filter status di atas tabel. size dan tabPosition tetap berlaku.
 * description.en: type="pills" (the default) marks the active tab with a rounded background and no underline. type="segmented" puts all tabs in one grey track and the active one becomes a raised white button; good for status filters above a table. size and tabPosition still apply.
 * control: type = pills | segmented* | line
 * control: size = small | middle* | large
 */
import { Tabs } from '@/components';

const items = [
  { key: 'all', label: 'All (57)', children: 'All purchase orders.' },
  { key: 'pending', label: 'Pending (14)', children: 'Orders waiting for approval.' },
  { key: 'approved', label: 'Approved (31)', children: 'Approved orders.' },
  { key: 'rejected', label: 'Rejected (12)', children: 'Rejected orders.' },
];

export default function Demo({ type = 'segmented', size = 'middle' }) {
  return <Tabs type={type} size={size} items={items} />;
}
