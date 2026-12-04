/**
 * title: Catatan bebas
 * title.en: Free notes
 * description: notes adalah catatan di kanvas yang tidak terikat ke langkah mana pun, mis. alasan sebuah perubahan atau aturan yang perlu diingat. Bila teksnya lebih dari satu baris, baris pertama tampil sebagai judul. Di editor, tombol catatan di toolbar (atau klik kanan kanvas lalu Add note) menambah catatan; seret untuk memindahkannya, tarik sudut kanan bawah untuk mengubah ukuran, klik dua kali untuk menulis (Ctrl+Enter atau klik di luar untuk menyimpan, Esc batal). Warna dan Delete ada di menu klik kanan catatan. Tanpa editable catatan hanya tampil.
 * description.en: notes are notes on the canvas that are not tied to any step, e.g. why something changed or a rule to keep in mind. With several lines, the first one shows as the title. In the editor, the note button in the toolbar (or right-click the canvas and pick Add note) adds one; drag it to move it, pull the bottom-right corner to resize, double-click to write (Ctrl+Enter or a click outside saves, Esc cancels). Color and Delete are in the note's right-click menu. Without editable notes are only shown.
 * control: mode = editor* | viewer
 */
import { useState } from 'react';
import { Building2Icon, FileCheck2Icon, FlowDiagram, SendIcon, UserCheckIcon } from '@/components';

const start = {
  nodes: [
    { key: 'request', title: 'Request', icon: <SendIcon />, x: 0, y: 150 },
    { key: 'manager', title: 'Manager', icon: <UserCheckIcon />, x: 180, y: 150 },
    { key: 'gm', title: 'General manager', description: 'new since Q1', icon: <Building2Icon />, color: 'info', x: 360, y: 150 },
    { key: 'po', title: 'PO issued', icon: <FileCheck2Icon />, color: 'success', x: 540, y: 150 },
  ],
  edges: [
    { from: 'request', to: 'manager' },
    { from: 'manager', to: 'gm' },
    { from: 'gm', to: 'po' },
  ],
  notes: [
    { key: 'note-1', x: 300, y: -10, w: 260, h: 110, text: 'Q1 change\nGeneral manager approval added for every request, decided in the January budget meeting.' },
    { key: 'note-2', x: -10, y: 30, w: 180, h: 80, color: 'info', text: 'Requester attaches 3 quotations' },
  ],
};

export default function Demo({ mode = 'editor' }) {
  const [route, setRoute] = useState(start);
  return (
    <FlowDiagram
      key={mode}
      editable={mode === 'editor'}
      nodes={route.nodes}
      edges={route.edges}
      notes={route.notes}
      onChange={setRoute}
      height={360}
      aria-label="Approval route with notes"
    />
  );
}
