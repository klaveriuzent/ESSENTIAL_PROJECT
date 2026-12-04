/**
 * title: Pilih banyak, salin, dan rapikan
 * title.en: Select several, copy, and tidy up
 * description: Shift+klik langkah, atau tahan Shift sambil menyeret di kanvas, untuk memilih beberapa langkah dan catatan (Ctrl+A memilih semua). Langkah terpilih bisa diseret bersama, dan klik kanan salah satunya membuka menu untuk semuanya (salin, duplikat, masukkan ke grup, hapus). Ctrl+C / Ctrl+X / Ctrl+V menyalin, memotong, dan menempel, termasuk sambungan di antaranya, grup yang semua langkahnya ikut tersalin, dan catatan yang terpilih, juga ke diagram lain di halaman yang sama; Ctrl+D menduplikat. Klik kanan kanvas yang kosong untuk menambah langkah atau catatan tepat di situ, menempel, memilih semua, atau merapikan. Tombol tongkat (Tidy up) menata ulang semua langkah; langkah dalam satu grup tetap berkumpul dan grup yang berdampingan tetap sejajar.
 * description.en: Shift+click steps, or hold Shift while dragging on the canvas, to select several steps and notes (Ctrl+A selects all). Selected steps drag together, and right-clicking one of them opens a menu for all of them (copy, duplicate, put in a group, delete). Ctrl+C / Ctrl+X / Ctrl+V copy, cut and paste, with the links between them, the groups whose steps are all copied, and the selected notes, also into another diagram on the same page; Ctrl+D duplicates. Right-click the empty canvas to add a step or a note right there, paste, select all, or tidy up. The wand button (Tidy up) lays every step out again; the steps of a group stay together and groups side by side stay in line.
 */
import { useState } from 'react';
import { Building2Icon, FileCheck2Icon, FlowDiagram, GitBranchIcon, MailIcon, SendIcon, UserCheckIcon } from '@/components';

const templates = [
  { type: 'approver', title: 'Approver', icon: <UserCheckIcon /> },
  { type: 'condition', title: 'Condition', icon: <GitBranchIcon />, color: 'warning', outputs: ['yes', 'no'] },
  { type: 'notify', title: 'Notify', icon: <MailIcon />, color: 'info' },
];

// steps placed by hand (a little untidy on purpose): try Tidy up
const start = {
  nodes: [
    { key: 'request', title: 'Request', icon: <SendIcon />, x: 0, y: 40 },
    { key: 'manager', title: 'Manager', icon: <UserCheckIcon />, x: 170, y: -30 },
    { key: 'amount', title: 'Amount', icon: <GitBranchIcon />, color: 'warning', outputs: ['yes', 'no'], x: 330, y: 90 },
    { key: 'director', title: 'Director', icon: <Building2Icon />, color: 'info', x: 560, y: -20 },
    { key: 'po', title: 'PO issued', icon: <FileCheck2Icon />, color: 'success', x: 720, y: 120 },
  ],
  edges: [
    { from: 'request', to: 'manager' },
    { from: 'manager', to: 'amount' },
    { from: 'amount', to: 'director', fromPort: 'yes' },
    { from: 'amount', to: 'po', fromPort: 'no' },
    { from: 'director', to: 'po' },
  ],
  groups: [{ key: 'approval', title: 'Approval', nodes: ['manager', 'director'] }],
  notes: [{ key: 'note-1', x: 0, y: 200, w: 200, h: 80, text: 'Try it\nShift+drag around steps and this note, then Ctrl+C / Ctrl+V' }],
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
        notes={route.notes}
        nodeTemplates={templates}
        onChange={(next, action) => {
          setRoute(next);
          setLast(action.type);
        }}
        height={380}
        aria-label="Approval route editor"
      />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">
        {route.nodes.length} steps, {route.edges.length} links · last change: {last}
      </p>
    </div>
  );
}
