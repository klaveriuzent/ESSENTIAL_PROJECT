// Sample pages for the "Full page" Admin Shell demo: each menu item opens a page built from a
// different mix of components, so the shell can be seen with real content.
import { useMemo, useState } from 'react';
import {
  Alert,
  ApprovalFlow,
  Avatar,
  Bar,
  Building2Icon,
  Button,
  Card,
  CircleCheckIcon,
  ClipboardCheckIcon,
  ClipboardListIcon,
  Col,
  Column,
  CommentThread,
  DatePicker,
  Descriptions,
  Drawer,
  FileCheck2Icon,
  FilterBar,
  FlowDiagram,
  Form,
  GitBranchIcon,
  HourglassIcon,
  Input,
  InputNumber,
  Line,
  LineItems,
  Modal,
  Pie,
  PlusIcon,
  Popconfirm,
  Progress,
  Radio,
  Row,
  Select,
  SendIcon,
  Skeleton,
  SlaBadge,
  Statistic,
  Steps,
  Switch,
  Table,
  Tabs,
  Tag,
  Timeline,
  Tiny,
  TruckIcon,
  UserCheckIcon,
  UsersIcon,
  applyFilters,
  initialsOf,
  message,
} from '@/components';
import { poValue, requestsByDept, requestsByStatus, rupiah, spendByVendor, weeklyLate, weeklyRequests } from '../column/_data.js';
import { formatDate, formatRupiah, orders } from '../table/_data.js';

const STATUS_COLORS = { Approved: 'success', Pending: 'warning', Rejected: 'error', Draft: 'default' };
const statusTag = (status) => <Tag color={STATUS_COLORS[status]}>{status}</Tag>;
const VENDORS = ['PT Alfa Jaya', 'CV Echo Bersama', 'PT Bravo Teknik', 'PT Delta Supply', 'CV Mike Mandiri', 'PT Kilo Indah'];

/** Dashboard: Statistic tiles, charts, and the latest orders. */
function Dashboard() {
  return (
    <Row gutter={[16, 16]}>
      {[
        ['Purchase Request', 150, <ClipboardListIcon className="text-primary dark:text-primary-light" />, undefined, weeklyRequests],
        ['Completed PO', 53, <CircleCheckIcon className="text-success dark:text-success-light" />, '%'],
        ['Active Vendors', 44, <TruckIcon className="text-warning" />],
        ['Pending Approval', 12, <HourglassIcon className="text-danger dark:text-danger-light" />, undefined, weeklyLate],
      ].map(([title, value, icon, suffix, trend]) => (
        <Col key={title} xs={12} lg={6}>
          <Card className="h-full">
            <Statistic title={title} value={value} prefix={icon} suffix={suffix} />
            {trend && <Tiny.Area data={trend} height={32} className="mt-2" aria-label={`${title}, last 12 weeks`} />}
          </Card>
        </Col>
      ))}
      <Col xs={24} lg={16}>
        <Card title="Requests by department" tools={['collapse', 'maximize']}>
          <Column data={requestsByDept} xField="month" yField="requests" colorField="dept" stack height={240} aria-label="Requests by department" />
        </Card>
      </Col>
      <Col xs={24} lg={8}>
        <Card title="Status this month" tools={['collapse', 'maximize']}>
          <Pie data={requestsByStatus} angleField="count" colorField="status" innerRadius={0.6} height={240} legend={{ position: 'bottom' }} aria-label="Requests by status" />
        </Card>
      </Col>
      <Col span={24}>
        <Card title="Latest purchase orders" extra={<a href="#" className="text-primary dark:text-primary-light">View all</a>}>
          <Table
            size="small"
            pagination={false}
            dataSource={orders.slice(0, 5)}
            scroll={{ x: 'max-content' }}
            columns={[
              { title: 'PO Number', dataIndex: 'poNumber' },
              { title: 'Vendor', dataIndex: 'vendor' },
              { title: 'Amount', dataIndex: 'amount', align: 'right', render: formatRupiah },
              { title: 'Status', dataIndex: 'status', render: statusTag },
            ]}
          />
        </Card>
      </Col>
    </Row>
  );
}

const ITEMS = ['Office Paper A4', 'Safety Helmet', 'Hydraulic Oil', 'Laptop', 'Printer Toner', 'Steel Pipe', 'Work Gloves', 'Cable Tray'].map((name, i) => ({
  key: i + 1,
  code: `ITM-${String(101 + i)}`,
  name,
  category: ['Office', 'Safety', 'Maintenance', 'IT', 'Office', 'Maintenance', 'Safety', 'Maintenance'][i],
  unit: ['Ream', 'Pcs', 'Liter', 'Unit', 'Pcs', 'Meter', 'Pair', 'Meter'][i],
  stock: [120, 8, 45, 3, 14, 60, 0, 22][i],
}));

/** Items: search + filter toolbar, Table, and a Modal form to add an item. */
function Items() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState();
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();
  const rows = ITEMS.filter((it) => it.name.toLowerCase().includes(query.toLowerCase()) && (!category || it.category === category));

  return (
    <Card
      title="Items"
      extra={
        <Button type="primary" size="small" icon={<PlusIcon />} onClick={() => setOpen(true)}>
          Add item
        </Button>
      }
    >
      <div className="mb-4 flex flex-wrap gap-2">
        <Input.Search placeholder="Search items" allowClear onSearch={setQuery} onChange={(e) => setQuery(e.target.value)} className="max-w-60" />
        <Select
          placeholder="All categories"
          allowClear
          value={category}
          onChange={setCategory}
          options={['Office', 'Safety', 'Maintenance', 'IT'].map((c) => ({ label: c, value: c }))}
          className="max-w-44"
        />
      </div>
      <Table
        dataSource={rows}
        pagination={false}
        scroll={{ x: 'max-content' }}
        columns={[
          { title: 'Code', dataIndex: 'code', width: 110 },
          { title: 'Name', dataIndex: 'name' },
          { title: 'Category', dataIndex: 'category', render: (c) => <Tag>{c}</Tag> },
          {
            title: 'Stock',
            dataIndex: 'stock',
            align: 'right',
            render: (s, r) => (s === 0 ? <Tag color="error">Out of stock</Tag> : s < 10 ? <Tag color="warning">{`${s} ${r.unit}`}</Tag> : `${s} ${r.unit}`),
          },
        ]}
      />
      <Modal
        title="Add item"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() =>
          form.validateFields().then((v) => {
            message.success(`${v.name} added`);
            form.resetFields();
            setOpen(false);
          })
        }
        destroyOnHidden
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="stock" label="Initial stock" rules={[{ required: true }]}>
            <InputNumber min={0} className="max-w-40" />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}

/** Vendors: clickable Table rows open a Drawer with Descriptions and a Timeline. */
function Vendors() {
  const [vendor, setVendor] = useState(null);
  const data = VENDORS.map((name, i) => ({
    key: name,
    name,
    city: ['Bekasi', 'Jakarta', 'Karawang', 'Tangerang', 'Bogor', 'Cikarang'][i],
    orders: orders.filter((o) => o.vendor === name).length,
    contact: ['Budi', 'Sari', 'Andi', 'Rina', 'Dewi', 'Agus'][i],
  }));
  const recent = vendor ? orders.filter((o) => o.vendor === vendor.name).slice(0, 4) : [];

  return (
    <Card title="Vendors">
      <Table
        dataSource={data}
        pagination={false}
        scroll={{ x: 'max-content' }}
        onRow={(record) => ({ onClick: () => setVendor(record), title: `Open ${record.name}` })}
        columns={[
          {
            title: 'Vendor',
            dataIndex: 'name',
            render: (name) => (
              <span className="flex items-center gap-2">
                <Avatar size="small">{initialsOf(name)}</Avatar>
                {name}
              </span>
            ),
          },
          { title: 'City', dataIndex: 'city' },
          { title: 'Orders', dataIndex: 'orders', align: 'right' },
        ]}
      />
      <Drawer title={vendor?.name} open={!!vendor} onClose={() => setVendor(null)}>
        {vendor && (
          <>
            <Descriptions
              column={1}
              size="small"
              items={[
                { label: 'City', children: vendor.city },
                { label: 'Contact', children: vendor.contact },
                { label: 'Total orders', children: vendor.orders },
              ]}
            />
            <h3 className="mt-6 mb-3 font-semibold">Recent orders</h3>
            <Timeline items={recent.map((o) => ({ color: o.status === 'Rejected' ? 'red' : o.status === 'Approved' ? 'green' : 'gray', children: `${o.poNumber} · ${formatDate(o.date)} · ${o.status}` }))} />
          </>
        )}
      </Drawer>
    </Card>
  );
}

/** Purchase Request: Steps above a validated Form; after submitting, the approval SLA and a discussion. */
function PurchaseRequest() {
  const [step, setStep] = useState(0);
  const [submittedAt, setSubmittedAt] = useState(null);
  const [comments, setComments] = useState([]);
  const [form] = Form.useForm();
  return (
    <div className="space-y-4">
      <Card>
        <Steps
          className="mb-6"
          current={step}
          items={[{ title: 'Request' }, { title: 'Approval' }, { title: 'Purchase Order' }, { title: 'Received' }]}
        />
        {step > 0 && (
          <>
            <Alert
              className="mb-4"
              type="success"
              variant="accent"
              showIcon
              message="Request submitted and waiting for approval."
              action={<SlaBadge start={submittedAt} deadline={submittedAt + 24 * 36e5} />}
            />
            <ApprovalFlow
              orientation="horizontal"
              className="mb-6"
              items={[
                { title: 'Requester', approver: { name: 'Admin Demo' }, status: 'approved', time: 'Just now' },
                { title: 'Supervisor', approver: { name: 'Budi Santoso' } },
                { title: 'Purchasing manager', approver: { name: 'Sari Dewi' } },
                { title: 'Finance', approver: { name: 'Andi Pratama' } },
              ]}
            />
          </>
        )}
        <Form
          form={form}
          labelCol={{ span: 6 }}
          wrapperCol={{ span: 18 }}
          initialValues={{ priority: 'normal', lines: [{ key: 'first', item: '', qty: 1, unit: 'Pcs', price: null }] }}
          onFinish={() => {
            message.success('Purchase request submitted');
            const now = Date.now();
            setSubmittedAt(now);
            setComments([
              { key: 'sent', type: 'activity', author: 'Admin Demo', content: 'submitted this request for approval', time: now, icon: <SendIcon />, color: 'info' },
            ]);
            setStep(1);
          }}
        >
          <div className="max-w-2xl">
            <Form.Item name="title" label="Title" rules={[{ required: true }]}>
              <Input placeholder="e.g. Safety equipment for line 2" />
            </Form.Item>
            <Form.Item name="vendor" label="Vendor" rules={[{ required: true }]}>
              <Select showSearch placeholder="Choose a vendor" options={VENDORS.map((v) => ({ label: v, value: v }))} />
            </Form.Item>
            <Form.Item name="needBy" label="Needed by" rules={[{ required: true }]}>
              <DatePicker className="max-w-52" />
            </Form.Item>
            <Form.Item name="priority" label="Priority">
              <Radio.Group optionType="button" options={['low', 'normal', 'urgent'].map((v) => ({ label: v[0].toUpperCase() + v.slice(1), value: v }))} />
            </Form.Item>
            <Form.Item name="notes" label="Notes">
              <Input.TextArea rows={3} />
            </Form.Item>
          </div>
          <div className="mb-2 text-sm font-medium">Items</div>
          <Form.Item name="lines" noStyle>
            <LineItems units={['Pcs', 'Box', 'Pair', 'Unit', 'Liter']} taxRate={0.11} taxLabel="PPN 11%" />
          </Form.Item>
          <Form.Item wrapperCol={{ span: 24 }} className="mt-5">
            <div className="flex gap-2">
              <Button type="primary" htmlType="submit">
                Submit
              </Button>
              <Button
                onClick={() => {
                  form.resetFields();
                  setStep(0);
                  setComments([]);
                }}
              >
                Reset
              </Button>
            </div>
          </Form.Item>
        </Form>
      </Card>
      {step > 0 && (
        <Card title="Discussion">
          <CommentThread
            items={comments}
            users={['Budi Santoso', 'Sari Dewi', 'Andi Pratama']}
            currentUser="Admin Demo"
            onSubmit={(text, { replyTo }) => {
              const item = { key: `c${Date.now()}`, author: 'Admin Demo', content: text, time: Date.now() };
              setComments((list) => (replyTo ? list.map((it) => (it.key === replyTo ? { ...it, replies: [...(it.replies ?? []), item] } : it)) : [...list, item]));
            }}
          />
        </Card>
      )}
    </div>
  );
}

const PO_FIELDS = [
  { key: 'poNumber', label: 'PO number', type: 'text' },
  { key: 'vendor', label: 'Vendor', type: 'select', options: VENDORS.map((v) => ({ label: v, value: v })) },
  { key: 'amount', label: 'Amount', type: 'number' },
  { key: 'date', label: 'Date', type: 'date' },
];

/** Purchase Order: Tabs per status, FilterBar, approval SLA, Progress for goods received, Popconfirm on cancel. */
function PurchaseOrder() {
  const [tab, setTab] = useState('all');
  const [filters, setFilters] = useState([]);
  const [search, setSearch] = useState('');
  const [cancelled, setCancelled] = useState(() => new Set());
  const [now] = useState(() => Date.now());
  const rows = useMemo(
    () => applyFilters(orders, filters, PO_FIELDS, search).filter((o) => !cancelled.has(o.key) && (tab === 'all' || o.status.toLowerCase() === tab)).slice(0, 8),
    [tab, cancelled, filters, search]
  );
  return (
    <Card>
      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={['all', 'pending', 'approved', 'rejected'].map((key) => ({ key, label: key[0].toUpperCase() + key.slice(1) }))}
      />
      <FilterBar className="mt-4" fields={PO_FIELDS} value={filters} onChange={setFilters} searchValue={search} onSearch={setSearch} />
      <Table
        className="mt-4"
        resizable
        dataSource={rows}
        pagination={false}
        scroll={{ x: 'max-content' }}
        columns={[
          { title: 'PO Number', dataIndex: 'poNumber' },
          { title: 'Vendor', dataIndex: 'vendor' },
          { title: 'Amount', dataIndex: 'amount', align: 'right', render: formatRupiah },
          { title: 'Status', dataIndex: 'status', render: statusTag },
          {
            title: 'Approval SLA',
            key: 'sla',
            render: (_, r) =>
              r.status === 'Pending' ? <SlaBadge variant="text" start={now - 24 * 36e5} deadline={now + (((r.key * 7) % 30) - 6) * 36e5} /> : <span className="text-ink/65 dark:text-ink-dark/65">-</span>,
          },
          {
            title: 'Received',
            key: 'received',
            width: 160,
            minWidth: 90,
            render: (_, r) => <Progress size="small" percent={r.status === 'Approved' ? (r.key * 37) % 101 : 0} />,
          },
          {
            title: '',
            key: 'action',
            render: (_, r) => (
              <Popconfirm
                title="Cancel this PO?"
                description={r.poNumber}
                okText="Cancel PO"
                cancelText="Keep"
                onConfirm={() => {
                  setCancelled((prev) => new Set(prev).add(r.key));
                  message.info(`${r.poNumber} cancelled`);
                }}
              >
                <Button type="link" danger size="small">
                  Cancel
                </Button>
              </Popconfirm>
            ),
          },
        ]}
      />
    </Card>
  );
}

/** Reports: a period switch above trend and comparison charts. */
function Reports() {
  const [period, setPeriod] = useState('6m');
  const months = period === '3m' ? 3 : 6;
  return (
    <div className="space-y-4">
      <Radio.Group
        optionType="button"
        value={period}
        onChange={(e) => setPeriod(e.target.value)}
        options={[
          { label: 'Last 3 months', value: '3m' },
          { label: 'Last 6 months', value: '6m' },
        ]}
      />
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="PO value">
            <Line data={poValue.slice(-months)} xField="month" yField="value" area point meta={{ value: { alias: 'PO value', formatter: rupiah } }} height={240} aria-label="PO value" />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="Requests by department">
            <Column data={requestsByDept.slice(-months * 4)} xField="month" yField="requests" colorField="dept" height={240} aria-label="Requests by department" />
          </Card>
        </Col>
        <Col span={24}>
          <Card title="Spend per vendor">
            <Bar data={spendByVendor} xField="spend" yField="vendor" label meta={{ spend: { alias: 'Spend', formatter: rupiah } }} aria-label="Spend per vendor" />
          </Card>
        </Col>
        <Col span={24}>
          <Card title="Orders by vendor" tools={['collapse', 'maximize']}>
            <Table
              size="small"
              dataSource={orders}
              groupBy="vendor"
              columnChooser
              exportable={{ filename: 'orders-by-vendor', separator: ';' }}
              printable={{ title: 'Orders by vendor' }}
              pagination={{ pageSize: 12 }}
              columns={[
                { title: 'PO Number', dataIndex: 'poNumber' },
                { title: 'Vendor', dataIndex: 'vendor', hidden: true },
                { title: 'Item', dataIndex: 'item' },
                { title: 'Qty', dataIndex: 'qty', align: 'right', aggregate: 'sum' },
                { title: 'Amount', dataIndex: 'amount', align: 'right', render: formatRupiah, aggregate: 'sum', aggregateRender: formatRupiah },
                { title: 'Date', dataIndex: 'date', render: formatDate },
              ]}
            />
          </Card>
        </Col>
      </Row>
      <Alert type="info" showIcon message="Reports are refreshed every night at 01:00." />
    </div>
  );
}

/** Approval route shown (and editable) under Settings. */
const APPROVAL_ROUTE = {
  nodes: [
    { key: 'submit', title: 'Request', description: 'by the requester', icon: <SendIcon /> },
    { key: 'amount', title: 'Amount', description: 'over 10 jt?', icon: <GitBranchIcon />, color: 'warning', outputs: ['yes', 'no'] },
    { key: 'manager', title: 'Manager', description: 'department head', icon: <UserCheckIcon /> },
    { key: 'director', title: 'Director', description: 'final approval', icon: <Building2Icon />, color: 'info' },
    { key: 'supervisor', title: 'Supervisor', description: 'team lead', icon: <UsersIcon />, color: 'secondary' },
    { key: 'purchasing', title: 'Purchasing', description: 'quotations', icon: <ClipboardCheckIcon />, color: 'success' },
    { key: 'po', title: 'PO', description: 'sent to the vendor', icon: <FileCheck2Icon />, color: 'success' },
  ],
  edges: [
    { from: 'submit', to: 'amount' },
    { from: 'amount', to: 'manager', fromPort: 'yes' },
    { from: 'amount', to: 'supervisor', fromPort: 'no' },
    { from: 'manager', to: 'director' },
    { from: 'director', to: 'purchasing' },
    { from: 'supervisor', to: 'purchasing' },
    { from: 'purchasing', to: 'po' },
  ],
};
const ROUTE_STEPS = [
  { type: 'approver', title: 'Approver', description: 'one person approves', icon: <UserCheckIcon /> },
  { type: 'condition', title: 'Condition', description: 'splits the route', icon: <GitBranchIcon />, color: 'warning', outputs: ['yes', 'no'] },
  { type: 'purchasing', title: 'Purchasing', description: 'quotations', icon: <ClipboardCheckIcon />, color: 'success' },
];

/** Settings: Tabs with a profile Form, the approval route editor, and notification Switches. */
function Settings() {
  const [route, setRoute] = useState(APPROVAL_ROUTE);
  return (
    <Card>
      <Tabs
        items={[
          {
            key: 'profile',
            label: 'Profile',
            children: (
              <Form layout="vertical" initialValues={{ name: 'Admin Demo', email: 'admin@example.com', dept: 'Purchasing' }} onFinish={() => message.success('Profile saved')} className="mt-4 max-w-md">
                <div className="mb-4 flex items-center gap-3">
                  <Avatar size="large">AD</Avatar>
                  <Button size="small">Change photo</Button>
                </div>
                <Form.Item name="name" label="Name" rules={[{ required: true }]}>
                  <Input />
                </Form.Item>
                <Form.Item name="email" label="Email" rules={[{ required: true }, { type: 'email' }]}>
                  <Input />
                </Form.Item>
                <Form.Item name="dept" label="Department">
                  <Select options={['Purchasing', 'Finance', 'Warehouse'].map((d) => ({ label: d, value: d }))} />
                </Form.Item>
                <Button type="primary" htmlType="submit">
                  Save
                </Button>
              </Form>
            ),
          },
          {
            key: 'approval',
            label: 'Approval route',
            children: (
              <div className="mt-4 space-y-3">
                <p className="text-sm text-ink/65 dark:text-ink-dark/65">
                  Requests above Rp 10.000.000 go to the manager and the director; smaller ones only to the supervisor. Drag from a dot to link steps, + adds a step, Delete removes the selection.
                </p>
                <FlowDiagram
                  editable
                  height={320}
                  aria-label="Approval route"
                  nodes={route.nodes}
                  edges={route.edges}
                  nodeTemplates={ROUTE_STEPS}
                  onChange={(next) => setRoute(next)}
                />
                <Button type="primary" onClick={() => message.success(`Route saved: ${route.nodes.length} steps`)}>
                  Save route
                </Button>
              </div>
            ),
          },
          {
            key: 'notifications',
            label: 'Notifications',
            children: (
              <ul className="mt-4 max-w-md divide-y divide-line dark:divide-line-dark">
                {[
                  ['New approval request', true],
                  ['PO approved or rejected', true],
                  ['Delivery reminders', false],
                  ['Weekly summary email', false],
                ].map(([label, on]) => (
                  <li key={label} className="flex items-center justify-between py-3 text-sm">
                    {label}
                    <Switch defaultChecked={on} aria-label={label} />
                  </li>
                ))}
              </ul>
            ),
          },
        ]}
      />
    </Card>
  );
}

/**
 * Placeholder while a page's data loads: the dashboard gets tiles and chart boxes, the other pages a
 * card with table-like rows, so the layout doesn't jump when the data arrives.
 */
export function PageSkeleton({ page }) {
  if (page === 'dashboard') {
    return (
      <Row gutter={[16, 16]}>
        {[1, 2, 3, 4].map((i) => (
          <Col key={i} xs={12} lg={6}>
            <Card>
              <Skeleton active title={{ width: '50%' }} paragraph={{ rows: 1, width: '30%' }} />
            </Card>
          </Col>
        ))}
        <Col xs={24} lg={16}>
          <Card>
            <Skeleton active paragraph={{ rows: 7 }} />
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card>
            <div className="flex justify-center py-4">
              <Skeleton.Avatar active size={180} />
            </div>
          </Card>
        </Col>
      </Row>
    );
  }
  return (
    <Card>
      <div className="mb-5 flex gap-2">
        <Skeleton.Input active />
        <Skeleton.Button active />
      </div>
      <Skeleton active title={false} paragraph={{ rows: 8 }} />
    </Card>
  );
}

/** Page component per menu key. */
export const PAGES = {
  dashboard: Dashboard,
  items: Items,
  vendors: Vendors,
  pr: PurchaseRequest,
  po: PurchaseOrder,
  reports: Reports,
  settings: Settings,
};
