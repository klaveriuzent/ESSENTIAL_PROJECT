/**
 * title: Kotak masuk persetujuan
 * title.en: Approval inbox
 * description: Satu antrean persetujuan untuk semua jenis dokumen (PR, PO, cuti, reimbursement) siap salin: kotak ringkasan (menunggu, mendesak, lewat SLA, total nilai), chip jenis dokumen dengan jumlahnya (Tag.CheckableTag), lalu ApprovalInbox dengan tab Semua / Mendesak / Didelegasikan, pencarian, sisa SLA per dokumen, serta centang beberapa dokumen untuk setujui atau tolak sekaligus (tolak selalu meminta alasan). Baris digambar lewat itemRender agar jenis dokumen berwarna dan dokumen yang sedang dibuka ditandai. Klik baris membuka pratinjau di kanan (di layar sempit di Drawer): isi berbeda per jenis (barang dan total PR/PO, tanggal dan saldo cuti, rincian klaim reimbursement), lalu Setujui, Minta revisi, atau Tolak dengan ReasonModal. Keputusan Anda tercatat di Timeline. Bingkai aplikasi memakai templates-shared/_shell.jsx dengan menu dari templates-common-shared/_menu.jsx.
 * description.en: One ready-to-copy approval queue for every kind of document (purchase requests, purchase orders, leave, expense claims): summary tiles (waiting, urgent, past SLA, total value), document type chips with counts (Tag.CheckableTag), then ApprovalInbox with All / Urgent / Delegated tabs, search, the SLA left per document, and ticking several documents to approve or reject at once (reject always asks for a reason). Rows are drawn through itemRender so the document type has a color and the open document is marked. Clicking a row opens a preview on the right (in a Drawer on narrow screens): its content depends on the type (items and total for requests and orders, dates and balance for leave, claim lines for expenses), then Approve, Ask for revision, or Reject with ReasonModal. Your decisions are logged in a Timeline. The app frame uses templates-shared/_shell.jsx with the menu from templates-common-shared/_menu.jsx.
 * iframe: 900
 */
import { useState } from 'react';
import {
  AlarmClockIcon,
  ApprovalInbox,
  Avatar,
  Button,
  Card,
  CheckIcon,
  Col,
  ConfigProvider,
  Descriptions,
  Drawer,
  Empty,
  Grid,
  HourglassIcon,
  InboxIcon,
  ReasonModal,
  RotateCcwIcon,
  Row,
  SlaBadge,
  Statistic,
  Table,
  Tag,
  Timeline,
  WalletIcon,
  XIcon,
  idID,
  initialsOf,
  message,
} from '@/components';
import { CommonShell } from '../templates-common-shared/_menu.jsx';
import { APPROVALS, DOC_TYPES, HOUR, NOW, SLA_ID, formatDate, formatTime, rupiah, shortRupiah } from '../templates-common-shared/_data.js';

const REJECT_REASONS = ['Melebihi anggaran', 'Spesifikasi kurang jelas', 'Minta penawaran pembanding', 'Tidak sesuai kebutuhan', 'Tanggal bentrok dengan jadwal tim'];
const REVISE_REASONS = ['Lampiran belum lengkap', 'Jumlah perlu dicek lagi', 'Pilih vendor lain', 'Perbaiki keterangan'];
const ms = (v) => new Date(v).getTime();
const sum = (list, f) => list.reduce((s, x) => s + f(x), 0);
const shortDay = (v) => new Date(v).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' });

/** The body of the preview, which depends on the kind of document. */
function DocBody({ doc }) {
  if (doc.type === 'Cuti') {
    const l = doc.leave;
    return (
      <Descriptions
        size="small"
        column={{ xs: 1, sm: 2 }}
        items={[
          { label: 'Jenis', children: l.kind },
          { label: 'Tanggal', children: `${shortDay(l.from)} – ${formatDate(l.to)}` },
          { label: 'Lama', children: `${l.days} hari kerja` },
          { label: 'Sisa saldo cuti', children: l.balance == null ? 'Tidak memotong saldo' : `${l.balance} hari → ${l.balance - l.days} hari` },
          { label: 'Pengganti selama cuti', children: l.delegate },
        ]}
      />
    );
  }
  const lines = doc.type === 'Reimbursement' ? doc.claims.map((c, i) => ({ key: i, ...c })) : doc.lines.map((l, i) => ({ key: i, ...l, total: l.qty * l.price }));
  const columns =
    doc.type === 'Reimbursement'
      ? [
          { title: 'Tanggal', dataIndex: 'date', width: 90, render: shortDay },
          { title: 'Jenis biaya', dataIndex: 'category' },
          { title: 'Jumlah', dataIndex: 'amount', align: 'right', render: rupiah },
        ]
      : [
          { title: 'Barang', dataIndex: 'name' },
          { title: 'Qty', dataIndex: 'qty', align: 'right', width: 90, render: (v, r) => `${v} ${r.unit}` },
          { title: 'Jumlah', dataIndex: 'total', align: 'right', render: rupiah },
        ];
  return (
    <div className="grid gap-3">
      {doc.vendor && (
        <p className="text-sm">
          <span className="text-ink/65 dark:text-ink-dark/65">Vendor: </span>
          {doc.vendor}
        </p>
      )}
      <Table
        size="small"
        rowKey="key"
        pagination={false}
        dataSource={lines}
        columns={columns}
        scroll={{ x: 'max-content' }}
        aria-label={doc.type === 'Reimbursement' ? 'Rincian klaim' : 'Daftar barang'}
        summary={() => (
          <Table.Summary>
            <Table.Summary.Row>
              <Table.Summary.Cell colSpan={2}>
                <span className="font-semibold">Total</span>
              </Table.Summary.Cell>
              <Table.Summary.Cell align="right">
                <span className="font-semibold tabular-nums">{rupiah(doc.amount)}</span>
              </Table.Summary.Cell>
            </Table.Summary.Row>
          </Table.Summary>
        )}
      />
    </div>
  );
}

/** Preview of one document with the decision buttons. */
function Preview({ doc, onApprove, onRevise, onReject }) {
  if (!doc) return <Empty image={<InboxIcon className="size-8" />} description="Pilih dokumen di daftar untuk melihat isinya" />;
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Tag color={DOC_TYPES[doc.type].color}>{DOC_TYPES[doc.type].label}</Tag>
        <span className="font-semibold">{doc.number}</span>
        {doc.delegatedFrom && <Tag color="processing">dari {doc.delegatedFrom}</Tag>}
        <SlaBadge className="ml-auto" start={doc.submittedAt} deadline={doc.deadline} locale={SLA_ID} />
      </div>
      <div>
        <h2 className="text-base font-semibold">{doc.title}</h2>
        <div className="mt-2 flex items-center gap-2 text-sm">
          <Avatar size="small" variant="gradient">
            {initialsOf(doc.requester)}
          </Avatar>
          <span className="min-w-0">
            <span className="block truncate">{doc.requester}</span>
            <span className="block text-xs text-ink/65 dark:text-ink-dark/65">
              {doc.department} · diajukan {formatDate(doc.submittedAt)} {formatTime(doc.submittedAt)}
            </span>
          </span>
          {doc.amount != null && <span className="ml-auto text-base font-semibold tabular-nums">{rupiah(doc.amount)}</span>}
        </div>
      </div>
      <DocBody doc={doc} />
      {doc.note && <p className="rounded-md border-l-4 border-primary/40 bg-black/[0.03] px-3 py-2 text-sm dark:bg-white/[0.04]">“{doc.note}”</p>}
      <div className="grid gap-2 border-t border-line pt-4 sm:flex sm:flex-wrap sm:justify-end dark:border-line-dark">
        <Button danger icon={<XIcon />} onClick={onReject}>
          Tolak
        </Button>
        <Button icon={<RotateCcwIcon />} onClick={onRevise}>
          Minta revisi
        </Button>
        <Button type="primary" icon={<CheckIcon />} onClick={onApprove}>
          Setujui
        </Button>
      </div>
    </div>
  );
}

const DECISION = {
  approve: { label: 'disetujui', color: 'green' },
  revise: { label: 'dikembalikan untuk revisi', color: 'orange' },
  reject: { label: 'ditolak', color: 'red' },
};

export default function Demo() {
  const wide = Grid.useBreakpoint().xl;
  const [items, setItems] = useState(APPROVALS);
  const [types, setTypes] = useState([]);
  const [openKey, setOpenKey] = useState(APPROVALS[0].key);
  const [drawer, setDrawer] = useState(false);
  const [asking, setAsking] = useState(null); // { mode: 'reject' | 'revise', keys }
  const [log, setLog] = useState([
    { key: 'l1', time: NOW - 50 * 6e4, text: 'PR-2026-0416 · Oli dan filter mesin', decision: 'approve' },
    { key: 'l2', time: NOW - 22 * HOUR, text: 'PO-2026-000776 · Meja lipat ruang rapat', decision: 'reject', reason: 'Minta penawaran pembanding' },
  ]);

  const shown = types.length ? items.filter((i) => types.includes(i.type)) : items;
  const open = items.find((i) => i.key === openKey);

  const decide = (keys, decision, reason) => {
    const done = items.filter((i) => keys.includes(i.key));
    setItems((list) => list.filter((i) => !keys.includes(i.key)));
    setLog((list) => [...done.map((d) => ({ key: `${d.key}-${decision}`, time: NOW, text: `${d.number} · ${d.title}`, decision, reason })), ...list]);
    if (keys.includes(openKey)) {
      setOpenKey(items.find((i) => !keys.includes(i.key))?.key ?? null);
      setDrawer(false);
    }
    message.success(`${keys.length} dokumen ${DECISION[decision].label}`);
  };

  const urgent = items.filter((i) => i.urgent || ms(i.deadline) - NOW <= 24 * HOUR);
  const tiles = [
    { title: 'Menunggu Anda', value: items.length, icon: <InboxIcon />, color: 'primary' },
    { title: 'Mendesak (≤ 24 jam)', value: urgent.length, icon: <HourglassIcon />, color: 'warning' },
    { title: 'Lewat SLA', value: items.filter((i) => ms(i.deadline) < NOW).length, icon: <AlarmClockIcon />, color: 'danger' },
    { title: 'Total nilai', value: sum(items, (i) => i.amount ?? 0), icon: <WalletIcon />, color: 'info', formatter: shortRupiah },
  ];

  const preview = (
    <Preview
      doc={open}
      onApprove={() => decide([open.key], 'approve')}
      onRevise={() => setAsking({ mode: 'revise', keys: [open.key] })}
      onReject={() => setAsking({ mode: 'reject', keys: [open.key] })}
    />
  );

  return (
    <ConfigProvider locale={idID}>
      <CommonShell active="approval-inbox" title="Persetujuan" breadcrumb={[{ title: 'Persetujuan' }]}>
        <Row gutter={[16, 16]} className="mb-4">
          {tiles.map((t) => (
            <Col key={t.title} xs={24} sm={12} xl={6}>
              <Card className="h-full">
                <Statistic variant="tile" icon={t.icon} color={t.color} title={t.title} value={t.value} formatter={t.formatter} />
              </Card>
            </Col>
          ))}
        </Row>

        <Row gutter={[16, 16]}>
          <Col xs={24} xl={14}>
            <Card>
              <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="Jenis dokumen">
                <Tag.CheckableTag checked={!types.length} onChange={() => setTypes([])}>
                  Semua jenis ({items.length})
                </Tag.CheckableTag>
                {Object.keys(DOC_TYPES).map((t) => (
                  <Tag.CheckableTag key={t} checked={types.includes(t)} onChange={(on) => setTypes((list) => (on ? [...list, t] : list.filter((x) => x !== t)))}>
                    {DOC_TYPES[t].label} ({items.filter((i) => i.type === t).length})
                  </Tag.CheckableTag>
                ))}
              </div>
              <ApprovalInbox
                items={shown}
                formatter={rupiah}
                rejectReasons={REJECT_REASONS}
                maxHeight={520}
                onApprove={(keys) => decide(keys, 'approve')}
                onReject={(keys, reason) => decide(keys, 'reject', reason)}
                onOpen={(item) => {
                  setOpenKey(item.key);
                  if (!wide) setDrawer(true);
                }}
                itemRender={(item, a) => (
                  <>
                    {a.checkbox}
                    <div
                      role="button"
                      tabIndex={-1}
                      onClick={a.open}
                      className={`flex min-w-0 flex-1 cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 border-l-2 py-3 pr-2 pl-2 ${wide && item.key === openKey ? 'border-primary' : 'border-transparent'}`}
                    >
                      <div className="min-w-0 flex-1 basis-56">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <Tag color={DOC_TYPES[item.type].color}>{item.type}</Tag>
                          <span className="font-medium">{item.number}</span>
                          {a.urgent && <Tag color="error">Mendesak</Tag>}
                          {item.delegatedFrom && <Tag color="processing">dari {item.delegatedFrom}</Tag>}
                        </div>
                        <div className="mt-0.5 truncate text-sm text-ink/70 dark:text-ink-dark/70">
                          {item.title} <span className="text-ink/65 dark:text-ink-dark/65">· {item.requester}</span>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                        {a.amount && <span className="font-medium whitespace-nowrap tabular-nums">{a.amount}</span>}
                        <SlaBadge className="sm:w-32" variant="text" start={item.submittedAt} deadline={item.deadline} locale={SLA_ID} />
                      </div>
                    </div>
                    {a.buttons}
                  </>
                )}
              />
            </Card>
          </Col>

          <Col xs={24} xl={10}>
            <div className="grid gap-4">
              {wide && <Card title="Pratinjau dokumen">{preview}</Card>}
              <Card title="Keputusan Anda">
                <Timeline
                  items={log.slice(0, 6).map((l) => ({
                    key: l.key,
                    color: DECISION[l.decision].color,
                    title: l.time === NOW ? 'baru saja' : `${shortDay(l.time)} ${formatTime(l.time)}`,
                    content: (
                      <span>
                        {l.text} <span className="text-ink/65 dark:text-ink-dark/65">{DECISION[l.decision].label}</span>
                        {l.reason && <span className="block text-xs text-ink/65 dark:text-ink-dark/65">Alasan: {l.reason}</span>}
                      </span>
                    ),
                  }))}
                />
              </Card>
            </div>
          </Col>
        </Row>

        <Drawer open={!wide && drawer && !!open} onClose={() => setDrawer(false)} title={open ? open.number : ''} width={520}>
          {preview}
        </Drawer>

        <ReasonModal
          open={!!asking}
          title={asking?.mode === 'revise' ? 'Kembalikan untuk revisi' : `Tolak ${asking?.keys.length ?? 0} dokumen`}
          description={asking?.mode === 'revise' ? 'Pemohon bisa memperbaiki lalu mengajukan lagi.' : 'Alasan ini dikirim ke pemohon lewat email dan notifikasi.'}
          reasons={asking?.mode === 'revise' ? REVISE_REASONS : REJECT_REASONS}
          required
          danger={asking?.mode === 'reject'}
          okText={asking?.mode === 'revise' ? 'Kembalikan' : 'Tolak'}
          onOk={(reason) => {
            decide(asking.keys, asking.mode, reason);
            setAsking(null);
          }}
          onCancel={() => setAsking(null)}
        />
      </CommonShell>
    </ConfigProvider>
  );
}
