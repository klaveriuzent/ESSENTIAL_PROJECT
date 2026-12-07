/*
 * Page scaffolds for the MCP tool scaffold_page: from a page kind and the entity's fields, a complete
 * React page that uses ESSENTIAL UI components the way their docs show. Plain string building, no
 * dependencies. The code is a starting point: sample rows stand in for the app's data.
 */

export const KINDS = ['list', 'detail', 'form', 'dashboard', 'approval'];
export const FIELD_TYPES = ['text', 'textarea', 'email', 'number', 'money', 'date', 'select', 'boolean'];

const TEXT = {
  id: {
    add: 'Tambah', save: 'Simpan', cancel: 'Batal', edit: 'Ubah', approve: 'Setujui', reject: 'Tolak', revise: 'Minta revisi',
    saved: 'Tersimpan', approved: 'Disetujui', rejected: 'Ditolak', sentBack: 'Dikembalikan untuk revisi',
    of: 'dari', total: 'Total', count: 'Jumlah', recent: 'Terbaru', byField: 'per', required: 'wajib diisi',
    rejectTitle: 'Tolak dokumen', reviseTitle: 'Minta revisi', reasons: ['Harga terlalu tinggi', 'Dokumen kurang lengkap', 'Budget tidak cukup'],
    approvalFlow: 'Alur persetujuan', details: 'Rincian', yes: 'Ya', no: 'Tidak', choose: 'Pilih',
  },
  en: {
    add: 'New', save: 'Save', cancel: 'Cancel', edit: 'Edit', approve: 'Approve', reject: 'Reject', revise: 'Request changes',
    saved: 'Saved', approved: 'Approved', rejected: 'Rejected', sentBack: 'Sent back for changes',
    of: 'of', total: 'Total', count: 'Count', recent: 'Recent', byField: 'by', required: 'is required',
    rejectTitle: 'Reject document', reviseTitle: 'Request changes', reasons: ['Price too high', 'Documents incomplete', 'Not enough budget'],
    approvalFlow: 'Approval flow', details: 'Details', yes: 'Yes', no: 'No', choose: 'Choose',
  },
};

const pascal = (s) =>
  String(s ?? '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('') || 'Record';
const camel = (s) => {
  const p = pascal(s);
  return p.charAt(0).toLowerCase() + p.slice(1);
};
// A JS string literal for any text: JSON escapes quotes, backslashes and line breaks, so text from
// the request (entity, labels, options) can never end the string and become code.
const q = (s) => JSON.stringify(String(s));

/** Fields cleaned up: { name, label, type, options: [{ label, value }], required }. */
export function normalizeFields(fields) {
  const list = Array.isArray(fields) && fields.length ? fields : [{ name: 'name', label: 'Name', type: 'text', required: true }];
  return list.map((f, i) => {
    const name = camel(f.name ?? f.key ?? f.label ?? `field${i + 1}`);
    let type = FIELD_TYPES.includes(f.type) ? f.type : f.options ? 'select' : 'text';
    const options = (f.options ?? []).map((o) => (typeof o === 'object' ? { label: String(o.label ?? o.value), value: String(o.value ?? o.label) } : { label: String(o), value: String(o) }));
    if (type === 'select' && !options.length) type = 'text';
    return { name, label: f.label ?? name, type, options, required: Boolean(f.required) };
  });
}

/** A sample value per field for row i, so the page shows something before the app wires its data. */
function sample(f, i) {
  switch (f.type) {
    case 'number':
      return String((i + 1) * 5);
    case 'money':
      return String((i + 1) * 12500000);
    case 'date':
      return q(`2026-${String(10 + (i % 3)).padStart(2, '0')}-${String(((5 + i * 7) % 28) + 1).padStart(2, '0')}`);
    case 'select':
      return q(f.options[i % f.options.length].value);
    case 'boolean':
      return i % 2 === 0 ? 'true' : 'false';
    case 'email':
      return q(`user${i + 1}@example.com`);
    default:
      return q(`${f.label} ${i + 1}`);
  }
}

const rowsCode = (fields, n = 4, idPrefix = 'REC') =>
  `const rows = [\n${Array.from({ length: n }, (_, i) => `  { key: ${q(`${idPrefix}-${String(i + 1).padStart(3, '0')}`)}, ${fields.map((f) => `${f.name}: ${sample(f, i)}`).join(', ')} },`).join('\n')}\n];`;

const optionsConst = (f) => `const ${f.name.toUpperCase()}_OPTIONS = [${f.options.map((o) => `{ label: ${q(o.label)}, value: ${q(o.value)} }`).join(', ')}];`;

// a select field whose name sounds like a status is shown as a colored Tag
const isStatus = (f) => f.type === 'select' && /status|state|tahap|stage/i.test(`${f.name} ${f.label}`);
const statusColors = (f) =>
  `const STATUS_COLOR = { ${f.options
    .map((o) => {
      const v = o.value.toLowerCase();
      const color = /approv|setuj|done|selesai|paid|lunas|closed/.test(v) ? 'success' : /reject|tolak|cancel|batal|overdue/.test(v) ? 'error' : /pend|tunggu|review|wait|progress|proses/.test(v) ? 'warning' : 'default';
      return `${q(o.value)}: '${color}'`;
    })
    .join(', ')} };`;

const formatters = (fields) => {
  const out = [];
  if (fields.some((f) => f.type === 'money')) out.push("const rupiah = (v) => (v == null ? '' : `Rp ${Number(v).toLocaleString('id-ID')}`);");
  if (fields.some((f) => f.type === 'date')) out.push("const formatDate = (v) => (v ? new Date(`${v}T00:00:00`).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '');");
  return out;
};

/** How a field's value is shown (table cell / description). */
function displayExpr(f, v, t) {
  if (f.type === 'money') return `rupiah(${v})`;
  if (f.type === 'date') return `formatDate(${v})`;
  if (f.type === 'boolean') return `(${v} ? ${q(t.yes)} : ${q(t.no)})`;
  if (isStatus(f)) return `<Tag color={STATUS_COLOR[${v}]}>{${v}}</Tag>`;
  if (f.type === 'select') return `${f.name.toUpperCase()}_OPTIONS.find((o) => o.value === ${v})?.label ?? ${v}`;
  return v;
}

function fieldControl(f, t) {
  switch (f.type) {
    case 'textarea':
      return '<Input.TextArea rows={3} />';
    case 'number':
      return '<InputNumber min={0} />';
    case 'money':
      return '<CurrencyInput />';
    case 'date':
      return '<DatePicker />';
    case 'select':
      return `<Select options={${f.name.toUpperCase()}_OPTIONS} placeholder={${q(`${t.choose} ${f.label.toLowerCase()}`)}} />`;
    case 'boolean':
      return '<Switch />';
    default:
      return '<Input />';
  }
}

function filterField(f) {
  const type = f.type === 'money' ? 'number' : f.type === 'textarea' || f.type === 'email' ? 'text' : f.type === 'boolean' ? 'select' : f.type;
  const extra = f.type === 'select' ? `, options: ${f.name.toUpperCase()}_OPTIONS` : f.type === 'boolean' ? ", options: [{ label: 'Yes', value: true }, { label: 'No', value: false }]" : '';
  return `{ key: ${q(f.name)}, label: ${q(f.label)}, type: '${type}'${extra} }`;
}

/** The import line for the names used, sorted. */
const importLine = (names, from) => `import { ${[...new Set(names)].sort((a, b) => a.localeCompare(b)).join(', ')} } from '${from}';`;

function listPage(entity, fields, t) {
  const name = `${pascal(entity)}ListPage`;
  const selects = fields.filter((f) => f.type === 'select');
  const status = fields.find(isStatus);
  const used = ['Button', 'FilterBar', 'Table', 'applyFilters', 'PlusIcon'];
  if (status) used.push('Tag');
  const cols = fields
    .filter((f) => f.type !== 'textarea')
    .map((f) => {
      const align = f.type === 'number' || f.type === 'money' ? ", align: 'right'" : '';
      const needsRender = ['money', 'date', 'boolean', 'select'].includes(f.type);
      const render = needsRender ? `, render: (v) => ${displayExpr(f, 'v', t)}` : '';
      return `  { title: ${q(f.label)}, dataIndex: ${q(f.name)}${align}${render} },`;
    })
    .join('\n');
  const consts = [...selects.map(optionsConst), status ? statusColors(status) : null, ...formatters(fields)].filter(Boolean).join('\n');
  const body = `export default function ${name}() {
  const [filters, setFilters] = useState([]);
  const [search, setSearch] = useState('');
  const shown = applyFilters(rows, filters, fields, search);

  return (
    <div className="space-y-3 p-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">{${q(entity)}}</h1>
        <Button type="primary" icon={<PlusIcon />}>
          ${t.add}
        </Button>
      </div>
      <FilterBar fields={fields} value={filters} onChange={setFilters} searchValue={search} onSearch={setSearch} extra={\`\${shown.length} ${t.of} \${rows.length}\`} />
      <Table dataSource={shown} columns={columns} pagination={{ pageSize: 10 }} scroll={{ x: 'max-content' }} />
    </div>
  );
}`;
  return { name, used, react: ['useState'], code: [consts, rowsCode(fields), `const fields = [\n${fields.map((f) => `  ${filterField(f)},`).join('\n')}\n];`, `const columns = [\n${cols}\n];`, body].filter(Boolean).join('\n\n') };
}

function formPage(entity, fields, t) {
  const name = `${pascal(entity)}FormPage`;
  const used = ['Button', 'Form', 'message'];
  const control = { textarea: 'Input', text: 'Input', email: 'Input', number: 'InputNumber', money: 'CurrencyInput', date: 'DatePicker', select: 'Select', boolean: 'Switch' };
  fields.forEach((f) => used.push(control[f.type]));
  const items = fields
    .map((f) => {
      const rules = [];
      if (f.required) rules.push(`{ required: true, message: ${q(`${f.label} ${t.required}`)} }`);
      if (f.type === 'email') rules.push("{ type: 'email' }");
      const attrs = [`name={${q(f.name)}}`, `label={${q(f.label)}}`];
      if (rules.length) attrs.push(`rules={[${rules.join(', ')}]}`);
      if (f.type === 'boolean') attrs.push('valuePropName="checked"');
      return `        <Form.Item ${attrs.join(' ')}>\n          ${fieldControl(f, t)}\n        </Form.Item>`;
    })
    .join('\n');
  const consts = fields.filter((f) => f.type === 'select').map(optionsConst).join('\n');
  const body = `export default function ${name}() {
  const [form] = Form.useForm();

  const save = async (values) => {
    // send values to your API here
    console.log(values);
    message.success(${q(t.saved)});
  };

  return (
    <div className="mx-auto max-w-2xl p-4">
      <h1 className="mb-4 text-xl font-semibold">{${q(entity)}}</h1>
      <Form form={form} layout="vertical" onFinish={save}>
${items}
        <div className="flex justify-end gap-2">
          <Button onClick={() => form.resetFields()}>${t.cancel}</Button>
          <Button type="primary" htmlType="submit">
            ${t.save}
          </Button>
        </div>
      </Form>
    </div>
  );
}`;
  return { name, used, react: [], code: [consts, body].filter(Boolean).join('\n\n') };
}

function detailItems(fields, t, record = 'record') {
  return fields.map((f) => `          { key: ${q(f.name)}, label: ${q(f.label)}, children: ${displayExpr(f, `${record}.${f.name}`, t)} },`).join('\n');
}

function detailPage(entity, fields, t) {
  const name = `${pascal(entity)}DetailPage`;
  const status = fields.find(isStatus);
  const used = ['Button', 'Card', 'Descriptions', 'PencilIcon'];
  if (status) used.push('Tag');
  const consts = [...fields.filter((f) => f.type === 'select').map(optionsConst), status ? statusColors(status) : null, ...formatters(fields)].filter(Boolean).join('\n');
  const body = `export default function ${name}({ record = rows[0] }) {
  return (
    <div className="mx-auto max-w-3xl p-4">
      <Card
        title={record.key}
        extra={
          <Button icon={<PencilIcon />}>${t.edit}</Button>
        }
      >
        <Descriptions
          bordered
          column={{ xs: 1, md: 2 }}
          items={[
${detailItems(fields, t)}
          ]}
        />
      </Card>
    </div>
  );
}`;
  return { name, used, react: [], code: [consts, rowsCode(fields, 1), body].filter(Boolean).join('\n\n') };
}

function approvalPage(entity, fields, t) {
  const name = `${pascal(entity)}ApprovalPage`;
  const status = fields.find(isStatus);
  const used = ['ApprovalFlow', 'Button', 'Card', 'Descriptions', 'ReasonModal', 'message'];
  if (status) used.push('Tag');
  const consts = [...fields.filter((f) => f.type === 'select').map(optionsConst), status ? statusColors(status) : null, ...formatters(fields)].filter(Boolean).join('\n');
  const flow = `const steps = [
  { key: 'submit', title: 'Submit', approver: { name: 'Requester' }, status: 'approved', time: '2026-12-01 09:12' },
  { key: 'manager', title: 'Manager', approver: { name: 'Department manager' }, status: 'pending' },
  { key: 'finance', title: 'Finance', approver: { name: 'Finance controller' }, status: 'waiting' },
];`;
  const body = `export default function ${name}({ record = rows[0] }) {
  const [asking, setAsking] = useState(null); // 'reject' | 'revise' | null

  const approve = async () => {
    // call your approval API here
    message.success(${q(t.approved)});
  };
  const sendBack = async (reason) => {
    // call your API with the reason here
    message.success(asking === 'reject' ? ${q(t.rejected)} : ${q(t.sentBack)});
    console.log(asking, reason);
    setAsking(null);
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-4 p-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <Card
        title={record.key}
        actions={[
          <Button key="revise" onClick={() => setAsking('revise')}>${t.revise}</Button>,
          <Button key="reject" danger onClick={() => setAsking('reject')}>${t.reject}</Button>,
          <Button key="approve" type="primary" onClick={approve}>${t.approve}</Button>,
        ]}
      >
        <Descriptions
          bordered
          column={1}
          items={[
${detailItems(fields, t)}
          ]}
        />
      </Card>
      <Card title={${q(t.approvalFlow)}}>
        <ApprovalFlow items={steps} />
      </Card>
      <ReasonModal
        open={asking !== null}
        title={asking === 'reject' ? ${q(t.rejectTitle)} : ${q(t.reviseTitle)}}
        reasons={[${t.reasons.map(q).join(', ')}]}
        danger={asking === 'reject'}
        onOk={sendBack}
        onCancel={() => setAsking(null)}
      />
    </div>
  );
}`;
  return { name, used, react: ['useState'], code: [consts, rowsCode(fields, 1), flow, body].filter(Boolean).join('\n\n') };
}

function dashboardPage(entity, fields, t) {
  const name = `${pascal(entity)}DashboardPage`;
  const money = fields.find((f) => f.type === 'money') ?? fields.find((f) => f.type === 'number');
  const group = fields.find(isStatus) ?? fields.find((f) => f.type === 'select');
  const status = fields.find(isStatus);
  const used = ['Card', 'Col', 'Row', 'Statistic', 'Table'];
  if (group) used.push('Column');
  if (status) used.push('Tag');
  const consts = [...fields.filter((f) => f.type === 'select').map(optionsConst), status ? statusColors(status) : null, ...formatters(fields)].filter(Boolean).join('\n');
  const tiles = [`        <Col xs={24} md={8}>\n          <Card>\n            <Statistic title={${q(`${t.count} ${entity}`)}} value={rows.length} />\n          </Card>\n        </Col>`];
  if (money) {
    tiles.push(
      `        <Col xs={24} md={8}>\n          <Card>\n            <Statistic title={${q(`${t.total} ${money.label}`)}} value={rows.reduce((s, r) => s + (r.${money.name} ?? 0), 0)}${money.type === 'money' ? ' prefix="Rp" groupSeparator="."' : ''} />\n          </Card>\n        </Col>`
    );
  }
  if (status) {
    const first = status.options.find((o) => /pend|tunggu|review|wait/i.test(o.value)) ?? status.options[0];
    tiles.push(`        <Col xs={24} md={8}>\n          <Card>\n            <Statistic title={${q(first.label)}} value={rows.filter((r) => r.${status.name} === ${q(first.value)}).length} />\n          </Card>\n        </Col>`);
  }
  const cols = fields
    .filter((f) => f.type !== 'textarea')
    .slice(0, 5)
    .map((f) => {
      const needsRender = ['money', 'date', 'boolean', 'select'].includes(f.type);
      return `  { title: ${q(f.label)}, dataIndex: ${q(f.name)}${f.type === 'money' || f.type === 'number' ? ", align: 'right'" : ''}${needsRender ? `, render: (v) => ${displayExpr(f, 'v', t)}` : ''} },`;
    })
    .join('\n');
  const chart = group
    ? `\nconst byGroup = ${group.name.toUpperCase()}_OPTIONS.map((o) => ({ ${group.name}: o.label, count: rows.filter((r) => r.${group.name} === o.value).length }));\n`
    : '';
  const chartCard = group
    ? `        <Col xs={24} lg={12}>\n          <Card title={${q(`${t.count} ${t.byField} ${group.label.toLowerCase()}`)}}>\n            <Column data={byGroup} xField={${q(group.name)}} yField="count" height={260} />\n          </Card>\n        </Col>\n`
    : '';
  const body = `export default function ${name}() {
  return (
    <div className="space-y-4 p-4">
      <h1 className="text-xl font-semibold">{${q(entity)}}</h1>
      <Row gutter={[16, 16]}>
${tiles.join('\n')}
      </Row>
      <Row gutter={[16, 16]}>
${chartCard}        <Col xs={24} lg={${group ? 12 : 24}}>
          <Card title={${q(t.recent)}}>
            <Table dataSource={rows} columns={columns} size="small" pagination={false} scroll={{ x: 'max-content' }} />
          </Card>
        </Col>
      </Row>
    </div>
  );
}`;
  return { name, used, react: [], code: [consts, rowsCode(fields, 6), chart.trim(), `const columns = [\n${cols}\n];`, body].filter(Boolean).join('\n\n') };
}

const BUILDERS = { list: listPage, form: formPage, detail: detailPage, approval: approvalPage, dashboard: dashboardPage };

/**
 * A complete page: { name, code } where code is a self-contained .jsx module.
 * @param {{ kind, entity, fields, import_from?: 'package' | 'repo', lang?: 'id' | 'en' }} args
 */
export function buildPage({ kind, entity = 'Record', fields, import_from = 'package', lang = 'id' }) {
  if (!KINDS.includes(kind)) throw new Error(`Unknown page kind "${kind}". Use one of: ${KINDS.join(', ')}.`);
  const t = TEXT[lang] ?? TEXT.id;
  const list = normalizeFields(fields);
  const page = BUILDERS[kind](entity, list, t);
  // helper constants (options, colors, formatters) that the page ended up not using are left out
  page.code = page.code
    .split('\n')
    .filter((line) => {
      const m = line.match(/^const (\w+) = /);
      if (!m || !/^(\w+_OPTIONS|STATUS_COLOR|rupiah|formatDate)$/.test(m[1])) return true;
      return page.code.split(new RegExp(`\\b${m[1]}\\b`)).length > 2;
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\n+/, '');
  const from = import_from === 'repo' ? '@/components' : '@klaveriuzent/essential-ui';
  const lines = [];
  if (page.react.length) lines.push(`import { ${page.react.join(', ')} } from 'react';`);
  lines.push(importLine(page.used.filter(Boolean), from));
  return { name: page.name, code: `${lines.join('\n')}\n\n${page.code}\n` };
}

/** Text answer of the MCP tool: a short note and the code block. */
export function scaffoldPage(args) {
  const { name, code } = buildPage(args);
  const fields = normalizeFields(args.fields);
  const article = /^[aeiou]/.test(args.kind) ? 'An' : 'A';
  const count = `${fields.length} ${fields.length === 1 ? 'field' : 'fields'}`;
  const note =
    args.lang === 'en'
      ? `# ${name}\n\n${article} ${args.kind} page for "${args.entity}" with ${count}. Sample rows stand in for your data: replace \`rows\` with your API call. ${args.import_from === 'repo' ? 'Imports use "@/components" (inside the ESSENTIAL UI repository).' : 'Imports use "@klaveriuzent/essential-ui" (an app that installed the package; load its CSS once, see get_guide("getting-started")).'} Use get_component for any component to adjust it.`
      : `# ${name}\n\nHalaman ${args.kind} untuk "${args.entity}" dengan ${fields.length} field. Baris contoh menggantikan data Anda: ganti \`rows\` dengan pemanggilan API. ${args.import_from === 'repo' ? 'Import memakai "@/components" (di dalam repositori ESSENTIAL UI).' : 'Import memakai "@klaveriuzent/essential-ui" (aplikasi yang memasang paketnya; muat CSS-nya sekali, lihat get_guide("getting-started")).'} Pakai get_component untuk menyesuaikan komponen mana pun.`;
  return { text: `${note}\n\n\`\`\`jsx\n${code}\`\`\`` };
}
