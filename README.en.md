<div align="center">

# ESSENTIAL UI

**UI components for internal business apps: dashboards, master data, transaction forms, approvals and reports.**
React, Web Components and Blazor, with the same look and the same component names.

[Bahasa Indonesia](README.md) · **English**

### [📘 Open the online docs →](https://klaveriuzent.github.io/ESSENTIAL_PROJECT/)

[![Docs](https://img.shields.io/badge/Docs-open%20site-0d6efd?style=for-the-badge&logo=readthedocs&logoColor=white)](https://klaveriuzent.github.io/ESSENTIAL_PROJECT/)
[![Frameworks & Packages](https://img.shields.io/badge/Frameworks%20%26%20Packages-pick%20a%20package-198754?style=for-the-badge)](https://klaveriuzent.github.io/ESSENTIAL_PROJECT/#/frameworks)
[![Changelog](https://img.shields.io/badge/Changelog-view-6f42c1?style=for-the-badge)](https://klaveriuzent.github.io/ESSENTIAL_PROJECT/#/changelog)

[![CI](https://github.com/klaveriuzent/ESSENTIAL_PROJECT/actions/workflows/ci.yml/badge.svg)](https://github.com/klaveriuzent/ESSENTIAL_PROJECT/actions/workflows/ci.yml)
[![Docs site](https://github.com/klaveriuzent/ESSENTIAL_PROJECT/actions/workflows/pages.yml/badge.svg)](https://github.com/klaveriuzent/ESSENTIAL_PROJECT/actions/workflows/pages.yml)
[![Release](https://img.shields.io/github/v/release/klaveriuzent/ESSENTIAL_PROJECT?color=0d6efd)](https://github.com/klaveriuzent/ESSENTIAL_PROJECT/releases)
[![License](https://img.shields.io/github/license/klaveriuzent/ESSENTIAL_PROJECT)](LICENSE)

[![Last commit](https://img.shields.io/github/last-commit/klaveriuzent/ESSENTIAL_PROJECT)](https://github.com/klaveriuzent/ESSENTIAL_PROJECT/commits/main)
[![Commit activity](https://img.shields.io/github/commit-activity/m/klaveriuzent/ESSENTIAL_PROJECT)](https://github.com/klaveriuzent/ESSENTIAL_PROJECT/pulse)
[![Open issues](https://img.shields.io/github/issues/klaveriuzent/ESSENTIAL_PROJECT)](https://github.com/klaveriuzent/ESSENTIAL_PROJECT/issues)
[![Open PRs](https://img.shields.io/github/issues-pr/klaveriuzent/ESSENTIAL_PROJECT)](https://github.com/klaveriuzent/ESSENTIAL_PROJECT/pulls)
[![Code size](https://img.shields.io/github/languages/code-size/klaveriuzent/ESSENTIAL_PROJECT)](https://github.com/klaveriuzent/ESSENTIAL_PROJECT)

![Node](https://img.shields.io/badge/Node-22.13%2B-339933?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-38bdf8?logo=tailwindcss&logoColor=white)
![.NET](https://img.shields.io/badge/.NET-8%20%7C%2010-512bd4?logo=dotnet&logoColor=white)
![Runtime dependencies](https://img.shields.io/badge/runtime%20dependencies-minimal-success)
![Dependabot](https://img.shields.io/badge/Dependabot-enabled-025e8c?logo=dependabot&logoColor=white)

</div>

---

## Quick links

| | |
|---|---|
| 📘 **Docs** | https://klaveriuzent.github.io/ESSENTIAL_PROJECT/ |
| 🧭 **Which package for my framework?** | [Frameworks & Packages](https://klaveriuzent.github.io/ESSENTIAL_PROJECT/#/frameworks) |
| 🚀 **Get started** | [Getting Started](https://klaveriuzent.github.io/ESSENTIAL_PROJECT/#/getting-started) |
| 📝 **Changelog** | [In the docs](https://klaveriuzent.github.io/ESSENTIAL_PROJECT/#/changelog) · [CHANGELOG.md](CHANGELOG.md) · [GitHub releases](https://github.com/klaveriuzent/ESSENTIAL_PROJECT/releases) |
| 🤖 **Use with an AI assistant** | [MCP server](https://klaveriuzent.github.io/ESSENTIAL_PROJECT/#/ai-mcp) |
| 📦 **Published packages** | [GitHub Packages](https://github.com/klaveriuzent?tab=packages&repo_name=ESSENTIAL_PROJECT) |
| ✅ **Build and release status** | [GitHub Actions](https://github.com/klaveriuzent/ESSENTIAL_PROJECT/actions) |

## Why ESSENTIAL UI

- **Over 90 React components**: admin layout, navigation, data entry, tables, charts, and business workflow
  components such as ApprovalFlow, ApprovalInbox, LineItems, TaxSummary, KanbanBoard and FlowDiagram.
- **Not only React.** Web Components (`<eui-*>`) for plain HTML, ASP.NET Razor Pages / MVC, Angular, Vue, Svelte,
  Laravel and Django, plus a typed Blazor package for .NET.
- **Fully customizable.** `classNames` / `styles` per part, `data-slot` markers for your own CSS, per-component
  presets through `ConfigProvider`, and theme tokens for colors, corner radius and density.
- **Strict and safe.** Minimal runtime dependencies, TypeScript types that pass `strict` mode, safe under a strict
  CSP, `javascript:` URLs blocked, and CSV export that neutralises formulas.
- **Bilingual docs** (Indonesian / English) with examples to try and copy, plus dark mode.

## Packages

All packages share one version number. Details, examples per framework and the support of each component are on
the [Frameworks & Packages](https://klaveriuzent.github.io/ESSENTIAL_PROJECT/#/frameworks) page.

| Package | For | Registry | Version | Status |
|---|---|---|---|---|
| `@klaveriuzent/essential-ui` | React (and Preact through `preact/compat`): every component | npm (GitHub Packages) | 0.3.0 | Stable |
| `@klaveriuzent/essential-ui-core` | Framework-free core: theme, icons, locale texts, business logic | npm (GitHub Packages) | 0.3.0 | Stable |
| [`@klaveriuzent/essential-ui-wc`](packages/wc/README.md) | Web Components `<eui-*>`: plain HTML, ASP.NET Razor Pages / MVC, Angular, Vue, Svelte, Laravel, Django, HTMX | npm (GitHub Packages) | 0.3.0 | New |
| [`Klaveriuzent.EssentialUI.Blazor`](packages/blazor/README.md) | Blazor: typed Razor components (`EuiButton`, `EuiTable`, ...) | NuGet (GitHub Packages) | 0.3.0 | New |
| Vue 3, Angular, Svelte | Dedicated packages, in that order | npm | - | Planned |

Until the dedicated packages ship, Angular, Vue and Svelte use the Web Components. The versions in this table are
checked by a test against the package files (`tests/frameworks.test.js`).

```mermaid
flowchart LR
  core["essential-ui-core<br/><small>theme, class recipes, icons,<br/>locale texts, business logic</small>"]
  react["essential-ui<br/><small>React components</small>"]
  wc["essential-ui-wc<br/><small>Web Components &lt;eui-*&gt;</small>"]
  blazor["EssentialUI.Blazor<br/><small>typed Razor components</small>"]
  core --> react
  core --> wc
  wc --> blazor
  wc -.-> others["Angular · Vue · Svelte<br/>Razor Pages · Laravel · Django · HTML"]
```

## Quick start

The packages are published to GitHub Packages. For npm, create `.npmrc` in the app folder (a GitHub token with
`read:packages`, needed even though the repository is public):

```
@klaveriuzent:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

<details open>
<summary><b>React</b></summary>

```bash
npm install @klaveriuzent/essential-ui
```

```jsx
import '@klaveriuzent/essential-ui/style.css'; // apps without Tailwind
import { Button, Card } from '@klaveriuzent/essential-ui';

<Card title="Purchase request PR-0012">
  <Button type="primary">Approve</Button>
</Card>;
```

Apps with Tailwind v4: in the main CSS, after `@import "tailwindcss";` add
`@import "@klaveriuzent/essential-ui/tailwind.css";`.

</details>

<details>
<summary><b>Plain HTML, ASP.NET Razor Pages / MVC, Laravel, Django</b> (Web Components)</summary>

```html
<link rel="stylesheet" href="/lib/essential-ui-wc/dist/style.css" />
<script type="module" src="/lib/essential-ui-wc/dist/essential-ui-wc.js"></script>

<form method="post">
  <eui-input name="vendor" placeholder="Vendor name" required></eui-input>
  <eui-select name="unit" options='[{"value":"pcs","label":"Pieces"},{"value":"box","label":"Box"}]'></eui-select>
  <eui-button type="primary" html-type="submit">Save</eui-button>
</form>
```

The fields post with a plain form submit. With a bundler: `npm install @klaveriuzent/essential-ui-wc`, then
`import '@klaveriuzent/essential-ui-wc';`.

</details>

<details>
<summary><b>Blazor</b> (.NET 8 / 10)</summary>

```bash
dotnet add package Klaveriuzent.EssentialUI.Blazor
```

```razor
@using EssentialUI.Blazor

<EuiInput @bind-Value="vendor" Placeholder="Vendor name" />
<EuiButton Type="ButtonType.Primary" OnClick="Save">Save</EuiButton>
```

Add the GitHub Packages NuGet source and the CSS / script files as in the [Blazor README](packages/blazor/README.md).

</details>

<details>
<summary><b>Angular, Vue, Svelte</b> (through the Web Components)</summary>

Install `@klaveriuzent/essential-ui-wc`, allow custom elements (Angular: `CUSTOM_ELEMENTS_SCHEMA`, Vue:
`compilerOptions.isCustomElement`), then use `<eui-*>` like any element. Data goes through properties, events are
`CustomEvent`s with a `detail`. Full examples per framework are on
[Frameworks & Packages](https://klaveriuzent.github.io/ESSENTIAL_PROJECT/#/frameworks).

</details>

## Roadmap

- **Dedicated Vue 3, Angular and Svelte packages**, in that order (until then: use the Web Components).
- **Component behaviour in the core** (keyboard, popups, field state), so every framework runs the same logic.
- **API calls**: built-in helpers to call endpoints, with login tokens, errors, timeouts and request
  cancellation, without a separate HTTP package.

## Working on this project

Needs [Node.js](https://nodejs.org) 22.13 or later (24 LTS recommended); the Blazor package also needs the .NET
SDK 8 or 10.

```bash
npm install
npm run dev      # opens the docs in the browser
```

| Command | What it does |
|---|---|
| `npm run dev` | Docs with live reload |
| `npm run build` | Static docs build to `dist/` |
| `npm run build:lib` | React library build to `lib/` (also writes the core types) |
| `npm run build:wc` | Web Components build (types, bundle and CSS) in `packages/wc/` |
| `npm run test:blazor` | Builds the Web Components, then builds and tests the Blazor package |
| `npm test` | Logic tests (`tests/*.test.js`) and render tests (React and Web Components) |
| `npm run lint` | Checks the code with Oxlint |
| `npm run check` | Lint, test and build at once; run it before committing |
| `npm run a11y` | Accessibility check of every demo in headless Chrome |
| `npm run mcp` | Starts the MCP server for AI assistants |

How to release a new version: [RELEASING.md](RELEASING.md).

## Using with an AI assistant (MCP)

The [`mcp/`](mcp/) folder holds a local MCP server that gives AI assistants the component list, props tables, code
examples, guides and per-framework usage. The assistant is told to detect the app's framework first and use the
matching package.

`.mcp.json` and `.vscode/mcp.json` in this repository are empty on purpose, so add the server yourself:

- **Claude Code:** in this folder run `claude mcp add essential-ui -- node mcp/server.js`, then check with `/mcp`.
- **VS Code:** fill `.vscode/mcp.json` with an `essential-ui` server (`"command": "node"`, `"args": ["mcp/server.js"]`) or use the **MCP: Add Server** command.
- **ChatGPT (Codex):** `codex mcp add essential-ui -- node <repo-path>/mcp/server.js`

Setup for other editors: the [Using with AI (MCP)](https://klaveriuzent.github.io/ESSENTIAL_PROJECT/#/ai-mcp) page.

## Folder structure

```
src/
├─ components/    one folder per React component; index.js holds every export
├─ docs/          the docs site (demos/, guides/, pages.js, frameworks.js)
├─ lib/           shared React helpers (overlay hooks, icon components, ...)
└─ library.js     library build entry
packages/
├─ core/          framework-free core (@klaveriuzent/essential-ui-core)
├─ wc/            Web Components <eui-*> (@klaveriuzent/essential-ui-wc)
└─ blazor/        Blazor components (Klaveriuzent.EssentialUI.Blazor)
mcp/              MCP server for AI assistants
tests/            logic tests (*.test.js), render tests (render/, wc/), strict type tests
```

## Adding a component or an example

- **New example:** add a file in `src/docs/demos/<component>/`, e.g. `03-new-example.jsx`, starting with a
  `title`, `title.en`, `description` and `description.en` comment. It shows up on the component's page.
- **New component:** create it in `src/components/`, export it from `src/components/index.js`, add an entry
  (title, group, props table) in `src/docs/pages.js`, then add its demo folder.
- **Logic worth testing:** put it in `packages/core/src` (JavaScript without JSX) and add `tests/<name>.test.js`.

The full guide is on the [Getting Started](https://klaveriuzent.github.io/ESSENTIAL_PROJECT/#/getting-started) page.

## Security

Found a vulnerability? Please don't open a public issue; report it through
[Security advisories](https://github.com/klaveriuzent/ESSENTIAL_PROJECT/security/advisories/new) in this repository.

## Star history

[![Star history](https://api.star-history.com/svg?repos=klaveriuzent/ESSENTIAL_PROJECT&type=Date)](https://star-history.com/#klaveriuzent/ESSENTIAL_PROJECT&Date)

## License

[MIT](LICENSE). Icon shapes from Lucide (ISC), see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
