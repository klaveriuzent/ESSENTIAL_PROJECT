/**
 * title: Menu klik kanan
 * title.en: Right-click menu
 * description: Klik kanan sebuah langkah (di layar sentuh: tekan lama; dari keyboard: fokus langkahnya lalu Shift+F10 atau tombol Menu). Di editor menunya sudah berisi Tambah langkah setelahnya, Duplikat, Hapus semua sambungan, grup, dan Hapus. nodeMenu(node, defaultItems) menambah item Anda sendiri; sebarkan defaultItems di tempat yang pas, atau tinggalkan. Isinya bisa berbeda per langkah, dan menu.onClick menerima { key, node } hanya untuk item Anda. Tanpa editable defaultItems kosong, jadi menunya hanya berisi item Anda (mode viewer). Sambungan juga punya menu (Edit label, Delete), dan edgeMenu menambah item sendiri dengan cara yang sama.
 * description.en: Right-click a step (on touch screens: a long press; from the keyboard: focus the step, then Shift+F10 or the Menu key). In the editor the menu already holds Add a step after, Duplicate, Remove links, groups, and Delete. nodeMenu(node, defaultItems) adds your own items; spread defaultItems where they fit, or leave them out. Items can differ per step, and menu.onClick gets { key, node } for your items only. Without editable defaultItems is empty, so the menu holds only your items (viewer mode). Links have a menu too (Edit label, Delete), and edgeMenu adds own items the same way.
 * control: mode = editor* | viewer
 */
import { useState } from 'react';
import { Building2Icon, FileCheck2Icon, FlowDiagram, GitBranchIcon, HistoryIcon, PencilIcon, SendIcon, UserCheckIcon, UsersIcon, message } from '@/components';

const start = {
  nodes: [
    { key: 'request', title: 'Request', description: 'by the requester', icon: <SendIcon /> },
    { key: 'manager', title: 'Manager', description: 'Budi Santoso', icon: <UserCheckIcon />, kind: 'approver' },
    { key: 'amount', title: 'Amount', description: 'over 10 jt?', icon: <GitBranchIcon />, color: 'warning', outputs: ['yes', 'no'] },
    { key: 'director', title: 'Director', description: 'Sari Dewi', icon: <Building2Icon />, color: 'info', kind: 'approver' },
    { key: 'po', title: 'PO issued', description: 'end of the route', icon: <FileCheck2Icon />, color: 'success' },
  ],
  edges: [
    { from: 'request', to: 'manager' },
    { from: 'manager', to: 'amount' },
    { from: 'amount', to: 'director', fromPort: 'yes' },
    { from: 'amount', to: 'po', fromPort: 'no' },
    { from: 'director', to: 'po' },
  ],
};

export default function Demo({ mode = 'editor' }) {
  const [route, setRoute] = useState(start);
  const editor = mode === 'editor';

  return (
    <FlowDiagram
      key={mode}
      editable={editor}
      nodes={route.nodes}
      edges={route.edges}
      onChange={setRoute}
      nodeMenu={(node, defaultItems) => ({
        items: [
          { key: 'edit', label: 'Edit step...', icon: <PencilIcon /> },
          node.kind === 'approver' && { key: 'approvers', label: 'Change approver', icon: <UsersIcon /> },
          { key: 'history', label: 'Approval history', icon: <HistoryIcon /> },
          ...(defaultItems.length ? [{ type: 'divider' }, ...defaultItems] : []),
        ].filter(Boolean),
        onClick: ({ key, node }) => message.info(`${key}: ${node.title}`),
      })}
      height={340}
      aria-label="Approval route"
    />
  );
}
