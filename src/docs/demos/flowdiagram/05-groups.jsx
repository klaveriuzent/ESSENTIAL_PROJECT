/**
 * title: Grup dengan judul
 * title.en: Groups with a title
 * description: groups menggambar kotak berwarna dengan judul (dan deskripsi) di belakang beberapa langkah, mis. bagian rute yang ditangani satu departemen. Kotaknya mengikuti langkah di dalamnya; seret judulnya untuk memindahkan semua langkah sekaligus. Di editor, klik kanan langkah lalu Add to group untuk memasukkannya ke grup (atau membuat grup baru). Klik dua kali judul grup (atau klik kanan lalu Edit title) untuk mengubah judul dan deskripsinya, lalu Enter untuk menyimpan. Warna dan Ungroup ada di menu grup. Perubahan masuk ke onChange sebagai { nodes, edges, groups } dengan action.type 'group'.
 * description.en: groups draw a tinted box with a title (and description) behind some steps, e.g. the part of a route one department handles. The box follows its steps; drag its title to move all of them at once. In the editor, right-click a step and pick Add to group to put it in a group (or start a new one). Double-click a group title (or right-click it and pick Edit title) to change its title and description, then Enter to save. Color and Ungroup are in the group's menu. Changes reach onChange as { nodes, edges, groups } with action.type 'group'.
 */
import { useState } from 'react';
import { Building2, ClipboardCheck, FileCheck2, Mail, Send, UserCheck, Wallet } from 'lucide-react';
import { FlowDiagram } from '@/components';

const start = {
  nodes: [
    { key: 'request', title: 'Request', description: 'by the requester', icon: <Send /> },
    { key: 'manager', title: 'Manager', description: 'approves', icon: <UserCheck /> },
    { key: 'quotation', title: 'Quotations', description: '3 vendors', icon: <ClipboardCheck />, color: 'success' },
    { key: 'budget', title: 'Budget check', description: 'cost center', icon: <Wallet />, color: 'warning' },
    { key: 'director', title: 'Director', description: 'final approval', icon: <Building2 />, color: 'info' },
    { key: 'po', title: 'PO issued', description: 'sent to vendor', icon: <FileCheck2 />, color: 'success' },
    { key: 'notify', title: 'Notify', description: 'email requester', icon: <Mail />, color: 'info' },
  ],
  edges: [
    { from: 'request', to: 'manager' },
    { from: 'manager', to: 'quotation' },
    { from: 'quotation', to: 'budget' },
    { from: 'budget', to: 'director' },
    { from: 'director', to: 'po' },
    { from: 'po', to: 'notify' },
  ],
  groups: [
    { key: 'purchasing', title: 'Purchasing department', description: 'quotations and budget, within 2 days', nodes: ['quotation', 'budget'] },
    { key: 'finance', title: 'Finance', color: 'info', nodes: ['director', 'po'] },
  ],
};

export default function Demo() {
  const [route, setRoute] = useState(start);
  const [last, setLast] = useState('-');

  return (
    <div className="space-y-3">
      <FlowDiagram
        editable
        nodes={route.nodes}
        edges={route.edges}
        groups={route.groups}
        onChange={(next, action) => {
          setRoute(next);
          setLast(action.type === 'group' ? `group (${action.change})` : action.type);
        }}
        height={360}
        aria-label="Purchasing route"
      />
      <p className="text-sm text-ink/65 dark:text-ink-dark/60">
        Groups: {route.groups.map((g) => `${g.title} (${g.nodes.length})`).join(', ') || '-'} · last change: {last}
      </p>
    </div>
  );
}
