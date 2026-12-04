import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { components, demosOf, findComponent, getComponent, getGuide, listComponents, searchDocs } from '../mcp/docs.js';
import { KINDS, buildPage } from '../mcp/scaffold.js';
import { handle, tools } from '../mcp/server.js';
import { pages } from '../src/docs/pages.js';

describe('MCP docs data', () => {
  it('lists every component of the docs menu, each with a demo folder', () => {
    const fromMenu = pages.flatMap((p) => (p.sections ?? []).map((s) => s.id));
    assert.deepEqual(components.map((c) => c.id), fromMenu);
    for (const c of components) assert.ok(demosOf(c.id).length > 0, `${c.id} has no demos`);
  });

  it('finds a component by id, title or table name', () => {
    assert.equal(findComponent('button').id, 'button');
    assert.equal(findComponent('KanbanBoard').id, 'kanbanboard');
    assert.equal(findComponent('form.item').id, 'form');
    assert.equal(findComponent('nope'), undefined);
  });

  it('returns the import line, API tables and example code', () => {
    const { text, error } = getComponent('form', 'en');
    assert.ok(!error);
    assert.match(text, /import \{ Form \} from '@klaveriuzent\/essential-ui';/); // type tables (Rule, FormInstance) left out
    assert.match(text, /### Form\.Item/);
    assert.match(text, /```jsx/);
    assert.match(getComponent('table', 'en').text, /import \{ Table \} from/); // not Column / Pagination
    assert.ok(getComponent('nope').error);
  });

  it('includes the helper files a demo imports', () => {
    const helpers = demosOf('adminlayout').flatMap((d) => d.helpers.map((h) => h.name));
    assert.ok(helpers.includes('adminlayout/_pages.jsx'));
  });

  it('searches in both languages', () => {
    assert.match(searchDocs('tanda tangan', 'id').split('\n')[0], /`signature`/);
    assert.match(searchDocs('signature', 'en').split('\n')[0], /`signature`/);
    assert.match(listComponents('id'), /## Panduan/);
  });

  it('returns guide pages by id and language', () => {
    assert.match(getGuide('getting-started', 'id').text, /^# Memulai/);
    assert.match(getGuide('ai-mcp', 'en').text, /^# Using with AI/);
    assert.ok(getGuide('nope').error);
  });
});

describe('MCP server', () => {
  it('answers initialize with the requested protocol version and lists the tools', () => {
    const init = handle('initialize', { protocolVersion: '2025-06-18' });
    assert.equal(init.protocolVersion, '2025-06-18');
    assert.deepEqual(init.capabilities, { tools: {} });
    const listed = handle('tools/list').tools;
    assert.deepEqual(listed.map((t) => t.name), tools.map((t) => t.name));
    assert.ok(listed.every((t) => !('run' in t)));
  });

  it('runs a tool and reports unknown tools and methods', () => {
    const res = handle('tools/call', { name: 'get_component', arguments: { id: 'button', include_code: false } });
    assert.equal(res.isError, false);
    assert.match(res.content[0].text, /^# Button/);
    assert.throws(() => handle('tools/call', { name: 'nope' }), { code: -32602 });
    assert.throws(() => handle('nope'), { code: -32601 });
    assert.equal(handle('notifications/initialized'), undefined);
  });

  it('scaffolds every page kind with the components it uses imported', () => {
    const fields = [
      { name: 'title', label: 'Judul', required: true },
      { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Pending', 'Approved'] },
      { name: 'amount', label: 'Nilai', type: 'money' },
      { name: 'neededBy', label: 'Dibutuhkan', type: 'date' },
      { name: 'urgent', label: 'Mendesak', type: 'boolean' },
    ];
    for (const kind of KINDS) {
      const { name, code } = buildPage({ kind, entity: 'Purchase Request', fields, import_from: 'repo' });
      assert.match(name, /^PurchaseRequest\w+Page$/);
      assert.match(code, new RegExp(`export default function ${name}`));
      const imported = code.match(/import \{ ([^}]+) \} from '@\/components';/)[1].split(', ');
      // every imported name is used, and every component tag used is imported
      for (const n of imported) assert.ok(new RegExp(`\\b${n}\\b`).test(code.split('\n').slice(2).join('\n')), `${kind}: ${n} imported but unused`);
      const tags = [...code.matchAll(/<([A-Z]\w*)/g)].map((m) => m[1]);
      for (const tag of tags) assert.ok(imported.includes(tag), `${kind}: <${tag}> not imported`);
      // brackets balance
      for (const [open, close] of ['()', '{}', '[]']) assert.equal(code.split(open).length, code.split(close).length, `${kind}: ${open}${close} unbalanced`);
    }
    assert.throws(() => buildPage({ kind: 'nope', entity: 'X', fields }), /Unknown page kind/);
  });

  it('runs scaffold_page and the pattern tools', () => {
    const res = handle('tools/call', { name: 'scaffold_page', arguments: { kind: 'form', entity: 'Vendor', fields: [{ name: 'email', type: 'email' }] } });
    assert.equal(res.isError, false);
    assert.match(res.content[0].text, /from '@klaveriuzent\/essential-ui'/);
    assert.match(res.content[0].text, /type: 'email'/);
    assert.match(handle('tools/call', { name: 'list_patterns', arguments: {} }).content[0].text, /`approval-page`/);
    const pattern = handle('tools/call', { name: 'get_pattern', arguments: { id: 'smart-search', import_from: 'repo' } });
    assert.match(pattern.content[0].text, /from '@\/components'/);
    assert.equal(handle('tools/call', { name: 'get_pattern', arguments: { id: 'nope' } }).isError, true);
  });

  it('talks JSON-RPC over stdio, one message per line', async () => {
    const child = spawn(process.execPath, [fileURLToPath(new URL('../mcp/server.js', import.meta.url))]);
    let out = '';
    child.stdout.on('data', (d) => (out += d));
    const lines = [
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {} } },
      { jsonrpc: '2.0', method: 'notifications/initialized' },
      { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'search_docs', arguments: { query: 'upload' } } },
    ];
    child.stdin.end(lines.map((l) => JSON.stringify(l)).join('\n') + '\n');
    await new Promise((resolve) => child.on('close', resolve));
    const replies = out.trim().split('\n').map((l) => JSON.parse(l));
    assert.deepEqual(replies.map((r) => r.id), [1, 2]); // nothing for the notification
    assert.match(replies[1].result.content[0].text, /`upload`/);
  });
});
