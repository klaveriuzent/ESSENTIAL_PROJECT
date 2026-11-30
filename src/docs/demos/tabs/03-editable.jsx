/**
 * title: Tab bisa ditambah dan ditutup
 * title.en: Add and close tabs
 * description: type="editable-card" menampilkan tombol × di tiap tab dan tombol + di ujung. onEdit(key, 'add' | 'remove') memberi tahu aksi mana yang diklik; isi items diatur sendiri. closable={false} membuat tab tidak bisa ditutup.
 * description.en: type="editable-card" shows a × on each tab and a + at the end. onEdit(key, 'add' | 'remove') reports which one was clicked; you update items yourself. closable={false} makes a tab permanent.
 */
import { useRef, useState } from 'react';
import { Tabs } from '@/components';

export default function Demo() {
  const counter = useRef(2);
  const [items, setItems] = useState([
    { key: 'home', label: 'Dashboard', children: 'This tab cannot be closed.', closable: false },
    { key: 'po-1', label: 'PO-2026-0001', children: 'Content of PO-2026-0001' },
    { key: 'po-2', label: 'PO-2026-0002', children: 'Content of PO-2026-0002' },
  ]);
  const [active, setActive] = useState('po-1');

  const onEdit = (key, action) => {
    if (action === 'add') {
      const n = ++counter.current;
      const label = `PO-2026-${String(n).padStart(4, '0')}`;
      setItems((list) => [...list, { key: label, label, children: `Content of ${label}` }]);
      setActive(label);
    } else {
      const idx = items.findIndex((i) => i.key === key);
      const next = items.filter((i) => i.key !== key);
      setItems(next);
      if (key === active) setActive(next[Math.max(0, idx - 1)]?.key);
    }
  };

  return <Tabs type="editable-card" items={items} activeKey={active} onChange={setActive} onEdit={onEdit} />;
}
