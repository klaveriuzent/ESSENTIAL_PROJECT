/**
 * title: Atur tampilan langkah dan garis
 * title.en: Style the steps and links
 * description: classNames dan styles mengatur bagian diagram: canvas, group, edge, label, count, node, card (kotak langkah), caption (keterangan di bawahnya), toolbar, issues, inspector, controls. nodeRender menggambar ulang keterangan di bawah langkah, di sini nama penyetuju dan batas waktu; kartu langkah, garis, klik, seret, dan keyboard tetap jalan.
 * description.en: classNames and styles style the diagram's parts: canvas, group, edge, label, count, node, card (the step box), caption (the text under it), toolbar, issues, inspector, controls. nodeRender redraws the caption under a step, here the approver and a deadline; the step card, links, clicks, dragging and keys keep working.
 */
import { Building2Icon, FileCheck2Icon, FlowDiagram, SendIcon, Tag, UserCheckIcon } from '@/components';

const nodes = [
  { key: 'submit', title: 'Diajukan', person: 'Rina Wati', due: 'selesai', icon: <SendIcon />, status: 'done' },
  { key: 'manager', title: 'Manajer', person: 'Andi Pratama', due: 'selesai', icon: <UserCheckIcon />, status: 'done' },
  { key: 'director', title: 'Direktur', person: 'Sari Dewi', due: 'sisa 4 jam', icon: <Building2Icon />, color: 'info', status: 'running' },
  { key: 'po', title: 'PO terbit', person: 'Purchasing', due: 'menunggu', icon: <FileCheck2Icon />, color: 'success', status: 'waiting' },
];

const edges = [
  { from: 'submit', to: 'manager', label: 'Rp 18,4 jt' },
  { from: 'manager', to: 'director' },
  { from: 'director', to: 'po' },
];

export default function Demo() {
  return (
    <FlowDiagram
      nodes={nodes}
      edges={edges}
      height={300}
      aria-label="Rute approval PR"
      classNames={{
        card: 'rounded-full shadow-md',
        label: 'fill-primary text-xs dark:fill-primary-light',
        controls: 'rounded-full',
      }}
      styles={{ root: { borderRadius: 16 } }}
      nodeRender={(n) => (
        <div className="grid justify-items-center gap-0.5">
          <span className="truncate text-[13px] font-semibold">{n.title}</span>
          <span className="truncate text-[11px] text-ink/65 dark:text-ink-dark/65">{n.person}</span>
          <Tag color={n.status === 'running' ? 'processing' : n.status === 'done' ? 'success' : 'default'} className="text-[10px] leading-4">
            {n.due}
          </Tag>
        </div>
      )}
    />
  );
}
