/**
 * title: Jenis, posisi, ukuran, dan isi tambahan
 * title.en: Type, position, size, and extra content
 * description: type="line" memberi garis bawah pada tab aktif, type="card" menampilkan tab seperti kartu. tabPosition menaruh tab di top, bottom, left, atau right. size tersedia large, middle, small. tabBarExtraContent menaruh isi di ujung bar, misalnya tombol.
 * description.en: type="line" underlines the active tab, type="card" shows card-style tabs. tabPosition puts the tabs at the top, bottom, left, or right. size can be large, middle, or small. tabBarExtraContent places content at the end of the bar, such as a button.
 * control: type = pills* | line | card
 * control: position = top | bottom | left | right
 * control: size = large | middle* | small
 */
import { Button, Tabs } from '@/components';

const items = ['Approved', 'Pending', 'Rejected'].map((s) => ({ key: s, label: s, children: `List of ${s.toLowerCase()} purchase orders.` }));

export default function Demo({ type = 'pills', position = 'top', size = 'middle' }) {
  return (
    <Tabs
      items={items}
      type={type}
      tabPosition={position}
      size={size}
      tabBarExtraContent={<Button size="small">Export</Button>}
      className="min-h-40"
    />
  );
}
