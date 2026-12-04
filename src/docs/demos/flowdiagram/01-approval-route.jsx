/**
 * title: Rute approval yang bercabang
 * title.en: Branching approval route
 * description: nodes berisi langkah dan edges sambungannya; tata letak kiri ke kanan dihitung otomatis. outputs memberi beberapa titik keluar dengan nama (di sini cabang nilai PR), dan edge memilihnya lewat fromPort. status menandai langkah: done (hijau), running (garis menuju langkah itu bergerak), error, dan waiting (redup). Geser latar untuk menggeser diagram, Ctrl + scroll atau tombol di pojok untuk zoom, dan seret langkah untuk merapikan posisinya.
 * description.en: nodes hold the steps and edges their links; the left-to-right layout is worked out for you. outputs gives a step several named exits (here the request amount branches), and an edge picks one with fromPort. status marks a step: done (green), running (the edge into it moves), error, and waiting (dimmed). Drag the background to pan, Ctrl + scroll or the corner buttons to zoom, and drag a step to tidy its place.
 */
import { Building2Icon, ClipboardCheckIcon, FileCheck2Icon, FlowDiagram, GitBranchIcon, SendIcon, UserCheckIcon, UsersIcon } from '@/components';

const nodes = [
  { key: 'submit', title: 'PR submitted', description: 'Rina Wati, 09:12', icon: <SendIcon />, status: 'done' },
  { key: 'amount', title: 'Amount check', description: 'Rp 18.400.000', icon: <GitBranchIcon />, color: 'warning', outputs: ['> 10 jt', '≤ 10 jt'], status: 'done' },
  { key: 'manager', title: 'Manager', description: 'Andi Pratama', icon: <UserCheckIcon />, status: 'done' },
  { key: 'director', title: 'Director', description: 'waiting since 10:40', icon: <Building2Icon />, color: 'info', status: 'running' },
  { key: 'supervisor', title: 'Supervisor', description: 'not needed', icon: <UsersIcon />, color: 'secondary' },
  { key: 'purchasing', title: 'Purchasing', description: 'quotation check', icon: <ClipboardCheckIcon />, color: 'success', status: 'waiting' },
  { key: 'po', title: 'PO issued', description: 'to the vendor', icon: <FileCheck2Icon />, color: 'success', status: 'waiting' },
];

const edges = [
  { from: 'submit', to: 'amount' },
  { from: 'amount', to: 'manager', fromPort: '> 10 jt' },
  { from: 'amount', to: 'supervisor', fromPort: '≤ 10 jt' },
  { from: 'manager', to: 'director' },
  { from: 'director', to: 'purchasing' },
  { from: 'supervisor', to: 'purchasing' },
  { from: 'purchasing', to: 'po' },
];

export default function Demo() {
  return <FlowDiagram nodes={nodes} edges={edges} height={340} aria-label="Approval route of PR-2026-0042" />;
}
