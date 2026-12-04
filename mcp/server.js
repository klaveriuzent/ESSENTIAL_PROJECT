#!/usr/bin/env node
/*
 * ESSENTIAL UI MCP server: lets an AI assistant read this documentation (components, API tables, example
 * code, guides) while it writes code. Runs from this repository over stdio:
 *
 *   node mcp/server.js
 *
 * The Model Context Protocol over stdio is JSON-RPC 2.0, one message per line, so it is implemented here
 * with Node alone, without extra packages. Only tools are offered. Logs go to stderr: stdout carries the
 * protocol.
 */
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { LANGS, getComponent, getGuide, listComponents, searchDocs } from './docs.js';
import { PATTERNS, getPattern, listPatterns } from './patterns.js';
import { FIELD_TYPES, KINDS, scaffoldPage } from './scaffold.js';

const SERVER = { name: 'essential-ui', version: '0.1.0' };
const PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];

const INSTRUCTIONS =
  'ESSENTIAL UI is a React component kit (Tailwind CSS v4) for business apps such as purchasing and approvals. ' +
  'Before writing UI code with it, look the component up: search_docs or list_components to find it, then ' +
  'get_component for its props and example code. Follow the examples: import from "@/components" inside this ' +
  'repository, or from "@klaveriuzent/essential-ui" in an app that installed the package. get_guide("getting-started") ' +
  'explains installing the package, loading its CSS, theme colors and dark mode. To start a whole page, ' +
  'scaffold_page writes a list, detail, form, dashboard or approval page from the entity fields, and ' +
  'list_patterns / get_pattern give recipes for common screens (including AI summary, smart search and ' +
  'filling fields from a document).';

const importFrom = {
  type: 'string',
  enum: ['package', 'repo'],
  description: 'package (default): import from "@klaveriuzent/essential-ui" in an app; repo: import from "@/components" inside this repository.',
};

const lang = { type: 'string', enum: LANGS, description: 'Language of the text: id (Indonesian) or en (English). Default: id.' };

export const tools = [
  {
    name: 'list_components',
    title: 'List components',
    description: 'Lists every ESSENTIAL UI component and guide by menu group, with its id and a one-line description.',
    inputSchema: { type: 'object', properties: { lang }, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: (a) => ({ text: listComponents(a.lang) }),
  },
  {
    name: 'get_component',
    title: 'Get component',
    description:
      'Returns one component: description, import line, props tables (name, description, type, default) and its examples with full source code.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Component id (e.g. "button", "table"), table name (e.g. "Form.Item") or title.' },
        lang,
        include_code: { type: 'boolean', description: 'Include the example source code. Default: true.' },
      },
      required: ['id'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: (a) => getComponent(a.id, a.lang, a.include_code ?? true),
  },
  {
    name: 'search_docs',
    title: 'Search docs',
    description:
      'Finds components and guides by keyword in Indonesian or English (e.g. "tanda tangan", "approval", "upload file", "date range"), best matches first.',
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string', description: 'Keywords.' }, lang },
      required: ['query'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: (a) => ({ text: searchDocs(a.query, a.lang) }),
  },
  {
    name: 'get_guide',
    title: 'Get guide',
    description:
      'Returns a guide page: "getting-started" (requirements, commands, folder structure, using the package in another app, theme colors, dark mode), "introduction", or "ai-mcp".',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Guide id, e.g. "getting-started".' }, lang },
      required: ['id'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: (a) => getGuide(a.id, a.lang),
  },
  {
    name: 'scaffold_page',
    title: 'Scaffold page',
    description:
      'Writes a complete React page that uses ESSENTIAL UI components, from a page kind and the entity fields: ' +
      'list (FilterBar + Table), detail (Card + Descriptions), form (Form with rules), dashboard (Statistic tiles, ' +
      'Column chart, Table) or approval (details, ApprovalFlow, approve / reject with ReasonModal). Sample rows ' +
      'stand in for the data. Labels follow lang.',
    inputSchema: {
      type: 'object',
      properties: {
        kind: { type: 'string', enum: KINDS, description: 'Page kind.' },
        entity: { type: 'string', description: 'What the page is about, e.g. "Purchase Request".' },
        fields: {
          type: 'array',
          description: 'The entity fields, in display order.',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string', description: 'Field key, e.g. "amount".' },
              label: { type: 'string', description: 'Display label.' },
              type: { type: 'string', enum: FIELD_TYPES, description: 'money = Rupiah amount; select needs options. Default text.' },
              options: { type: 'array', items: { type: 'string' }, description: 'Choices of a select field.' },
              required: { type: 'boolean' },
            },
            required: ['name'],
            additionalProperties: false,
          },
        },
        import_from: importFrom,
        lang,
      },
      required: ['kind', 'entity', 'fields'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: (a) => scaffoldPage(a),
  },
  {
    name: 'list_patterns',
    title: 'List patterns',
    description: 'Lists recipes for common business screens built with ESSENTIAL UI (list with filters, approval page, dashboard, AI summary, smart search, ...).',
    inputSchema: { type: 'object', properties: { lang }, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: () => ({ text: listPatterns() }),
  },
  {
    name: 'get_pattern',
    title: 'Get pattern',
    description: 'Returns one recipe from list_patterns with its full example code.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', enum: PATTERNS.map((p) => p.id), description: 'Pattern id.' }, import_from: importFrom, lang },
      required: ['id'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: (a) => getPattern(a.id, a.import_from),
  },
];

class RpcError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

/** Answers one JSON-RPC request; returns the result, or undefined for notifications. */
export function handle(method, params = {}) {
  switch (method) {
    case 'initialize': {
      const asked = params.protocolVersion;
      return {
        protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
        capabilities: { tools: {} },
        serverInfo: SERVER,
        instructions: INSTRUCTIONS,
      };
    }
    case 'ping':
      return {};
    case 'tools/list':
      return { tools: tools.map(({ run: _run, ...t }) => t) };
    case 'tools/call': {
      const tool = tools.find((t) => t.name === params.name);
      if (!tool) throw new RpcError(-32602, `Unknown tool: ${params.name}`);
      const args = { ...params.arguments };
      if (args.lang !== undefined && !LANGS.includes(args.lang)) args.lang = 'id';
      args.lang ??= 'id';
      try {
        const { text, error } = tool.run(args);
        return { content: [{ type: 'text', text }], isError: Boolean(error) };
      } catch (err) {
        return { content: [{ type: 'text', text: `Error: ${err.message}` }], isError: true };
      }
    }
    default:
      if (method?.startsWith('notifications/')) return undefined;
      throw new RpcError(-32601, `Method not found: ${method}`);
  }
}

/** Reads requests from stdin line by line and writes the answers to stdout. */
function serve() {
  const send = (msg) => process.stdout.write(`${JSON.stringify(msg)}\n`);
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on('line', (line) => {
    if (!line.trim()) return;
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
      return;
    }
    if (typeof msg.method !== 'string') return; // a reply to a server request; none are sent
    const isRequest = msg.id !== undefined && msg.id !== null;
    try {
      const result = handle(msg.method, msg.params);
      if (isRequest) send({ jsonrpc: '2.0', id: msg.id, result: result ?? {} });
    } catch (err) {
      if (isRequest) send({ jsonrpc: '2.0', id: msg.id, error: { code: err.code ?? -32603, message: err.message } });
    }
  });
  rl.on('close', () => process.exit(0));
  console.error(`${SERVER.name} MCP server ${SERVER.version} ready (stdio)`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) serve();
