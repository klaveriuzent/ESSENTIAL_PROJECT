/**
 * title: Memantau jumlah dan jalur dokumen
 * title.en: Watching amounts and the path of a document
 * description: count pada sambungan menampilkan jumlah di tengah garis, mis. berapa PR yang lewat bulan ini; warnanya mengikuti status langkah di kedua ujungnya. path berisi urutan langkah yang dilalui satu dokumen: langkah itu diberi nomor, sambungannya disorot, dan cabang yang tidak dilalui dipudarkan. minimap menambah peta kecil di pojok kiri bawah untuk diagram yang besar; klik atau seret di peta untuk berpindah.
 * description.en: count on a link shows an amount in the middle of the line, e.g. how many requests went that way this month; its color follows the state of the steps at both ends. path holds the steps one document went through, in order: those steps are numbered, their links highlighted, and the branches it did not take faded. minimap adds a small map in the bottom-left corner for big diagrams; click or drag on it to move there.
 * control: doc = all* | PR-0138 | PR-0141
 */
import { Building2Icon, ClipboardCheckIcon, FileCheck2Icon, FlowDiagram, GitBranchIcon, PackageCheckIcon, ReceiptIcon, RotateCcwIcon, SendIcon, UserCheckIcon, WalletIcon } from '@/components';

const nodes = [
  { key: 'request', title: 'Request', icon: <SendIcon />, status: 'done' },
  { key: 'manager', title: 'Manager', icon: <UserCheckIcon />, status: 'done' },
  { key: 'amount', title: 'Amount', description: 'over 10 jt?', icon: <GitBranchIcon />, color: 'warning', outputs: ['yes', 'no'], status: 'done' },
  { key: 'director', title: 'Director', icon: <Building2Icon />, color: 'info', status: 'done' },
  { key: 'budget', title: 'Budget check', icon: <WalletIcon />, color: 'warning', status: 'done' },
  { key: 'revise', title: 'Revise', icon: <RotateCcwIcon />, color: 'danger' },
  { key: 'quotation', title: 'Quotations', icon: <ClipboardCheckIcon />, color: 'success', status: 'running' },
  { key: 'po', title: 'PO issued', icon: <FileCheck2Icon />, color: 'success', status: 'waiting' },
  { key: 'receipt', title: 'Goods receipt', icon: <PackageCheckIcon />, color: 'success', status: 'waiting' },
  { key: 'invoice', title: 'Invoice', icon: <ReceiptIcon />, color: 'info', status: 'waiting' },
];

const edges = [
  { from: 'request', to: 'manager', count: 142 },
  { from: 'manager', to: 'amount', count: 131 },
  { from: 'amount', to: 'director', fromPort: 'yes', count: 38 },
  { from: 'amount', to: 'budget', fromPort: 'no', count: 93 },
  { from: 'director', to: 'quotation', count: 35 },
  { from: 'director', to: 'revise', label: 'rejected', count: 3 },
  { from: 'budget', to: 'quotation', count: 90 },
  { from: 'revise', to: 'manager', label: 'resubmit' },
  { from: 'quotation', to: 'po', count: '118 PO' },
  { from: 'po', to: 'receipt', count: 104 },
  { from: 'receipt', to: 'invoice', count: 97 },
];

const PATHS = {
  'PR-0138': ['request', 'manager', 'amount', 'director', 'revise', 'manager', 'amount', 'director', 'quotation'],
  'PR-0141': ['request', 'manager', 'amount', 'budget', 'quotation', 'po', 'receipt'],
};

export default function Demo({ doc = 'all' }) {
  return <FlowDiagram nodes={nodes} edges={edges} path={PATHS[doc]} minimap height={380} aria-label="Purchasing process this month" />;
}
