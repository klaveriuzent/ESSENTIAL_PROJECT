/**
 * title: Panel detail, validasi, dan label sambungan
 * title.en: Detail panel, validation, and link labels
 * description: Klik sebuah langkah: inspector(node, { update, close, issues }) menampilkan panel di samping, di sini berisi form yang mengubah langkah lewat update (mengetik tanpa jeda dihitung satu langkah undo). validate memeriksa rute: langkah yang tidak tersambung, output yang belum diarahkan (mis. cabang "no"), langkah yang tidak terjangkau dari awal, dan rute tanpa akhir. Fungsi validate menambah aturan Anda sendiri, di sini setiap approver wajib punya nama. Langkah yang bermasalah diberi tanda merah, dan jumlah masalahnya tampil di pojok; klik untuk melompat ke langkahnya. Klik dua kali sebuah sambungan (atau klik kanan lalu Edit label) untuk menulis labelnya. validateFlow juga bisa dipanggil sendiri sebelum menyimpan.
 * description.en: Click a step: inspector(node, { update, close, issues }) shows a side panel, here a form that changes the step through update (typing without a pause counts as one undo step). validate checks the route: steps with no links, outputs that lead nowhere (e.g. a "no" branch), steps that cannot be reached from the start, and a route with no end. A validate function adds your own rules, here every approver needs a name. Steps with problems get a red mark, and the number of problems shows in the corner; click it to jump to the step. Double-click a link (or right-click it and pick Edit label) to write its label. validateFlow can also be called on its own before saving.
 */
import { useState } from 'react';
import { Building2Icon, FileCheck2Icon, FlowDiagram, GitBranchIcon, Input, InputNumber, Select, SendIcon, UserCheckIcon } from '@/components';

const PEOPLE = ['Budi Santoso', 'Sari Dewi', 'Andi Pratama', 'Rina Wati'].map((p) => ({ label: p, value: p }));

const templates = [
  { type: 'approver', title: 'Approver', icon: <UserCheckIcon />, kind: 'approver' },
  { type: 'condition', title: 'Condition', icon: <GitBranchIcon />, color: 'warning', outputs: ['yes', 'no'] },
  { type: 'end', title: 'PO issued', icon: <FileCheck2Icon />, color: 'success' },
];

const start = {
  nodes: [
    { key: 'request', title: 'Request', description: 'by the requester', icon: <SendIcon /> },
    { key: 'manager', title: 'Manager', description: 'Budi Santoso', icon: <UserCheckIcon />, kind: 'approver', approver: 'Budi Santoso', hours: 24 },
    { key: 'amount', title: 'Amount', description: 'over 10 jt?', icon: <GitBranchIcon />, color: 'warning', outputs: ['yes', 'no'] },
    { key: 'director', title: 'Director', icon: <Building2Icon />, color: 'info', kind: 'approver', hours: 48 },
    { key: 'po', title: 'PO issued', description: 'end of the route', icon: <FileCheck2Icon />, color: 'success' },
  ],
  edges: [
    { from: 'request', to: 'manager' },
    { from: 'manager', to: 'amount' },
    { from: 'amount', to: 'director', fromPort: 'yes', label: '> 10 jt' },
    { from: 'director', to: 'po' },
  ],
};

function Field({ label, children }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-ink/65 dark:text-ink-dark/65">{label}</span>
      {children}
    </label>
  );
}

export default function Demo() {
  const [route, setRoute] = useState(start);
  const [issues, setIssues] = useState([]);

  return (
    <div className="space-y-3">
      <FlowDiagram
        editable
        nodes={route.nodes}
        edges={route.edges}
        nodeTemplates={templates}
        onChange={setRoute}
        validate={({ nodes }) => nodes.filter((n) => n.kind === 'approver' && !n.approver).map((n) => ({ key: n.key, message: 'Pick an approver' }))}
        onValidate={setIssues}
        inspector={(node, { update }) => (
          <div className="space-y-4">
            <Field label="Title">
              <Input value={node.title ?? ''} onChange={(e) => update({ title: e.target.value })} />
            </Field>
            {node.kind === 'approver' ? (
              <>
                <Field label="Approver">
                  <Select
                    value={node.approver}
                    placeholder="Pick a person"
                    options={PEOPLE}
                    allowClear
                    onChange={(approver) => update({ approver, description: approver })}
                  />
                </Field>
                <Field label="Time to approve (hours)">
                  <InputNumber value={node.hours} min={1} max={240} onChange={(hours) => update({ hours })} />
                </Field>
              </>
            ) : (
              <Field label="Description">
                <Input value={node.description ?? ''} onChange={(e) => update({ description: e.target.value })} />
              </Field>
            )}
          </div>
        )}
        height={400}
        aria-label="Approval route editor"
      />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">{issues.length ? `Cannot save yet: ${issues.length} to fix.` : 'Ready to save.'}</p>
    </div>
  );
}
