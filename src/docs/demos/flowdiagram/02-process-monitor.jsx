/**
 * title: Memantau proses otomatis
 * title.en: Watching an automated process
 * description: Sambungan yang kembali ke langkah sebelumnya (loop) digambar melewati bagian bawah diagram, lengkap dengan labelnya. onNodeClick dan selectedKey menyorot langkah yang diklik, misalnya untuk menampilkan detailnya di bawah; onNodeMove memberi tahu posisi baru setelah langkah diseret, misalnya untuk disimpan sebagai x / y.
 * description.en: An edge that goes back to an earlier step (a loop) is drawn along the bottom of the diagram, label included. onNodeClick and selectedKey highlight the clicked step, e.g. to show its details below; onNodeMove reports the new place after a step was dragged, e.g. to save it as x / y.
 */
import { useState } from 'react';
import { CalendarClockIcon, DatabaseIcon, Descriptions, FlowDiagram, MailIcon, SplitIcon, Tag, TimerIcon, TriangleAlertIcon, message } from '@/components';

const nodes = [
  { key: 'schedule', title: 'Every morning', description: '07:00', icon: <CalendarClockIcon />, status: 'done', info: 'Started 07:00:02, took 0.2 s' },
  { key: 'fetch', title: 'Open requests', description: '12 found', icon: <DatabaseIcon />, color: 'info', status: 'done', info: '12 approved requests without a PO' },
  { key: 'split', title: 'Per vendor', description: '5 vendors', icon: <SplitIcon />, color: 'secondary', status: 'done', info: 'Grouped into 5 vendors' },
  { key: 'rfq', title: 'Send RFQ', description: '4 of 5 sent', icon: <MailIcon />, status: 'running', info: 'Mailing vendor 5 of 5 (PT Kilo Indah)' },
  { key: 'wait', title: 'Wait replies', description: 'up to 2 days', icon: <TimerIcon />, color: 'warning', status: 'waiting', info: 'Starts after the last email' },
  { key: 'alert', title: 'Bounce alert', description: '1 address failed', icon: <TriangleAlertIcon />, color: 'danger', status: 'error', info: 'cs@mike-mandiri.example rejected the email' },
];

const edges = [
  { from: 'schedule', to: 'fetch' },
  { from: 'fetch', to: 'split' },
  { from: 'split', to: 'rfq' },
  { from: 'rfq', to: 'wait' },
  { from: 'rfq', to: 'alert', label: 'bounced' },
  { from: 'wait', to: 'split', label: 'next vendor' },
];

const TONE = { done: 'success', running: 'processing', error: 'error', waiting: 'default' };

export default function Demo() {
  const [selected, setSelected] = useState('rfq');
  const node = nodes.find((n) => n.key === selected);

  return (
    <div className="space-y-4">
      <FlowDiagram
        nodes={nodes}
        edges={edges}
        height={360}
        selectedKey={selected}
        onNodeClick={(n) => setSelected(n.key)}
        onNodeMove={(key, pos) => message.info(`${key} moved to x ${pos.x}, y ${pos.y}`)}
        aria-label="Daily RFQ run"
      />
      {node && (
        <Descriptions
          size="small"
          column={3}
          items={[
            { label: 'Step', children: node.title },
            { label: 'Status', children: <Tag color={TONE[node.status]}>{node.status}</Tag> },
            { label: 'Details', children: node.info },
          ]}
        />
      )}
    </div>
  );
}
