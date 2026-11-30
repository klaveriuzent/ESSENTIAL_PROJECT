/**
 * title: Jenis, posisi, ukuran, dan isi tambahan
 * title.en: Type, position, size, and extra content
 * description: type="card" menampilkan tab seperti kartu. tabPosition menaruh tab di top, bottom, left, atau right. size tersedia large, middle, small. tabBarExtraContent menaruh isi di ujung bar, misalnya tombol.
 * description.en: type="card" shows card-style tabs. tabPosition puts the tabs at the top, bottom, left, or right. size can be large, middle, or small. tabBarExtraContent places content at the end of the bar, such as a button.
 */
import { useState } from 'react';
import { Button, Radio, Tabs } from '@/components';

const items = ['Approved', 'Pending', 'Rejected'].map((s) => ({ key: s, label: s, children: `List of ${s.toLowerCase()} purchase orders.` }));

export default function Demo() {
  const [type, setType] = useState('line');
  const [position, setPosition] = useState('top');
  const [size, setSize] = useState('middle');

  return (
    <>
      <div className="mb-5 flex flex-wrap gap-3">
        <Radio.Group optionType="button" size="small" options={['line', 'card']} value={type} onChange={(e) => setType(e.target.value)} />
        <Radio.Group optionType="button" size="small" options={['top', 'bottom', 'left', 'right']} value={position} onChange={(e) => setPosition(e.target.value)} />
        <Radio.Group optionType="button" size="small" options={['large', 'middle', 'small']} value={size} onChange={(e) => setSize(e.target.value)} />
      </div>
      <Tabs
        items={items}
        type={type}
        tabPosition={position}
        size={size}
        tabBarExtraContent={<Button size="small">Export</Button>}
        className="min-h-40"
      />
    </>
  );
}
