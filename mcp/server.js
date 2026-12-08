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
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { LANGS, searchDocs } from './docs.js';
import { FRAMEWORKS, FRAMEWORK_NAMES, GUIDE_IDS, getComponentFor, getFrameworkGuide, getGuideFor, listComponentsFor } from './frameworks.js';
import { PATTERNS, getPattern, listPatterns } from './patterns.js';
import { FIELD_TYPES, KINDS, scaffoldPage } from './scaffold.js';
import { hasSourceFlags, withSourceFlags } from '../scripts/node-flags.mjs';

// the server's version is the package version
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const SERVER = { name: 'essential-ui', version };
// one request line at most (a scaffold request with many fields is still far below this)
const MAX_LINE = 1_000_000;
const PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];

const INSTRUCTIONS =
  'ESSENTIAL UI is a UI library for business apps such as purchasing and approvals, in several packages: React ' +
  '(@klaveriuzent/essential-ui, every component), Web Components (@klaveriuzent/essential-ui-wc, <eui-*> elements ' +
  'for plain HTML, server-rendered pages, Angular, Svelte), Vue (@klaveriuzent/essential-ui-vue, Eui* Vue 3 ' +
  'components with v-model, slots and events; in the repository, ships in the next release) and Blazor ' +
  '(Klaveriuzent.EssentialUI.Blazor, Eui* Razor components). FIRST detect the app stack: package.json dependencies ' +
  'react -> React (preact -> React via preact/compat); vue or nuxt -> Vue; @angular/core or svelte -> Web ' +
  'Components; a *.csproj using Microsoft.AspNetCore.Components ' +
  '(Blazor Web App, Server, WebAssembly, .razor pages) -> Blazor; ASP.NET Razor Pages / MVC (.cshtml) -> Web ' +
  'Components; plain HTML, PHP / Laravel Blade, Python / Django templates -> Web Components. Then use the matching ' +
  'package and syntax, and pass that framework to the tools: get_framework_guide(framework) for install, setup and ' +
  'binding rules; list_components(framework) for what exists there; get_component(id, framework) for usage. Never ' +
  'mix React components into a non-React app; when a component is not available in that framework, say so and use ' +
  'the nearest option get_component suggests. For React: search_docs or list_components to find a component, then ' +
  'get_component for its props and example code; import from "@/components" inside this repository, or from ' +
  '"@klaveriuzent/essential-ui" in an app that installed the package. get_guide("getting-started") explains ' +
  'installing the React package, loading its CSS, theme colors and dark mode. scaffold_page writes a whole React ' +
  'page (list, detail, form, dashboard, approval) from the entity fields, and list_patterns / get_pattern give React ' +
  'recipes for common screens (including AI summary, smart search and filling fields from a document).';

const framework = {
  type: 'string',
  enum: FRAMEWORKS,
  description:
    'The app framework: react (default), web-components, html, angular, svelte (these four use the <eui-*> Web Components), vue (the Vue package, Eui* Vue components) or blazor.',
};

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
    description:
      'Lists every ESSENTIAL UI component and guide by menu group, with its id, a one-line description and its support ' +
      '(React, Web Components <eui-*>, Vue Eui*, Blazor Eui*). With framework, lists only the components available there.',
    inputSchema: { type: 'object', properties: { lang, framework }, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: (a) => listComponentsFor(a.lang, a.framework),
  },
  {
    name: 'get_component',
    title: 'Get component',
    description:
      'Returns one component: description, import line, props tables (name, description, type, default) and its examples with full source code. ' +
      'With framework (other than react): its usage there instead (Web Components element markup and API: attributes, events, slots; Vue ' +
      'components with props, v-model and events; or Blazor components and parameters), or a clear note that it is not available yet with the nearest option.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Component id (e.g. "button", "table"), table name (e.g. "Form.Item") or title.' },
        lang,
        include_code: { type: 'boolean', description: 'Include the example source code (for Web Components: the element API). Default: true.' },
        framework,
      },
      required: ['id'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: (a) => getComponentFor(a.id, a.lang, a.include_code ?? true, a.framework),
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
      'Returns a guide page: "getting-started" (requirements, commands, folder structure, using the package in another app, theme colors, dark mode), ' +
      '"frameworks" (which package for which framework, package status, element conventions), "introduction", "theme-builder" or "ai-mcp".',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Guide id, e.g. "getting-started".' }, lang },
      required: ['id'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: (a) => getGuideFor(a.id, a.lang),
  },
  {
    name: 'get_framework_guide',
    title: 'Get framework guide',
    description:
      'Returns install, setup, a minimal working example and the binding rules for one stack: react, html (no bundler), ' +
      'web-components (with a bundler), aspnet (Razor Pages / MVC), blazor, angular, vue (the Vue package, Nuxt included), svelte, laravel or django; plus the ' +
      '<eui-*> conventions and security notes. Without framework: the decision table (which package for which stack) and package status.',
    inputSchema: {
      type: 'object',
      properties: { framework: { type: 'string', enum: GUIDE_IDS, description: 'The stack.' }, lang },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: (a) => getFrameworkGuide(a.framework, a.lang),
  },
  {
    name: 'scaffold_page',
    title: 'Scaffold page',
    description:
      'Writes a complete React page that uses ESSENTIAL UI components, from a page kind and the entity fields: ' +
      'list (FilterBar + Table), detail (Card + Descriptions), form (Form with rules), dashboard (Statistic tiles, ' +
      'Column chart, Table) or approval (details, ApprovalFlow, approve / reject with ReasonModal). Sample rows ' +
      'stand in for the data. Labels follow lang. React only for now: for another framework it returns a note pointing to get_framework_guide.',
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
        framework,
        lang,
      },
      required: ['kind', 'entity', 'fields'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
    run: (a) => scaffoldPageFor(a),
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

/** scaffold_page writes React code only; for another framework it says so instead of writing the wrong code. */
function scaffoldPageFor(a) {
  if (!a.framework || a.framework === 'react') return scaffoldPage(a);
  if (!FRAMEWORKS.includes(a.framework)) {
    return { error: true, text: `Unknown framework: "${a.framework}". Choices: ${FRAMEWORKS.join(', ')}.` };
  }
  const f = a.framework;
  const text =
    a.lang === 'en'
      ? `scaffold_page writes React pages only for now, so no ${FRAMEWORK_NAMES[f]} code was generated. Build the page from the components available there: ` +
        `get_framework_guide("${f}") for setup and binding rules, list_components(framework: "${f}") for what exists, and ` +
        `get_component(id, framework: "${f}") for each component's usage. Do not paste the React version into a ${FRAMEWORK_NAMES[f]} app.`
      : `scaffold_page untuk sementara hanya menulis halaman React, jadi tidak ada kode ${FRAMEWORK_NAMES[f]} yang dibuat. Susun halamannya dari komponen yang tersedia di sana: ` +
        `get_framework_guide("${f}") untuk setup dan aturan binding, list_components(framework: "${f}") untuk daftar komponennya, dan ` +
        `get_component(id, framework: "${f}") untuk cara pakai tiap komponen. Jangan menempelkan versi React ke aplikasi ${FRAMEWORK_NAMES[f]}.`;
  return { text };
}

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
    if (line.length > MAX_LINE) {
      send({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Request too large' } });
      return;
    }
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
      return;
    }
    // null, numbers, strings and batches (arrays, not used by MCP) are not requests
    if (!msg || typeof msg !== 'object' || Array.isArray(msg)) {
      send({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } });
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

// The Vue answers read the Vue components, which reach the core package's TypeScript source: started
// without the flags Node needs for that (plain `node mcp/server.js`), the server restarts itself once with them.
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  if (hasSourceFlags()) serve();
  else {
    const child = spawn(process.execPath, withSourceFlags(...process.execArgv, process.argv[1], ...process.argv.slice(2)), { stdio: 'inherit' });
    child.on('exit', (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
  }
}
