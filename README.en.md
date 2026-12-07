# ESSENTIAL UI

[Bahasa Indonesia](README.md) · **English**

A set of React components (Tailwind CSS v4) for internal web apps: dashboards, master data, transaction forms,
approvals, and reports. The admin page shell, tables, forms, charts, and workflow components such as ApprovalFlow,
KanbanBoard, and FlowDiagram are ready to use. A new app does not have to build them from scratch.

- **61 components** in one package: Layout, Navigation, Data Entry, Data Display, and Feedback.
- **No large UI library.** Built directly on React and Tailwind CSS. Charts are drawn with its own SVG and the
  icons the components need are built in, so there are few packages to watch.
- **Dark mode** and theme colors that can be changed from one file.
- **Bilingual documentation** (Indonesian / English) with live examples whose code can simply be copied.
- **MCP server** so the AI assistant in your editor can read the documentation while it writes code.

## Where it is heading

Its scope will widen, staying focused on web apps:

- **Across frameworks:** modules that are not tied to React, so they work with other JavaScript frameworks and
  build tools such as Vite.
- **Calling APIs:** built-in functions for calling endpoints, including the login token, error and timeout
  handling, and cancelling requests, with no separate HTTP package needed.

## Running the documentation

Requires [Node.js](https://nodejs.org) 22.13 or newer (24 LTS recommended).

```bash
npm install
npm run dev      # opens the documentation in the browser
```

The documentation covers every component, its props tables, and its examples. Start with the **Introduction** and
**Getting Started** pages.

| Command | What it does |
|---|---|
| `npm run dev` | Documentation with automatic reload |
| `npm run build` | Builds the static documentation into `dist/` |
| `npm run build:lib` | Builds the library into `lib/` |
| `npm run pack:lib` | Builds the library, then packs it into `klaveriuzent-essential-ui-x.y.z.tgz` |
| `npm test` | Tests in the `tests/` folder (Node's built-in test runner) |
| `npm run lint` | Checks the code with Oxlint |
| `npm run check` | Lint, test, and build in one go; run it before committing |
| `npm run mcp` | Runs the MCP server for AI assistants |

## Using it in another app

Documentation online: https://klaveriuzent.github.io/ESSENTIAL_PROJECT/

1. Install the package from GitHub Packages. In the app folder, create an `.npmrc` file:

   ```
   @klaveriuzent:registry=https://npm.pkg.github.com
   //npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
   ```

   `GITHUB_TOKEN` is a GitHub token with `read:packages` (needed even though the repo is public). Then:

   ```bash
   npm install @klaveriuzent/essential-ui
   ```

2. Or without a registry, from a package file: run `npm run pack:lib` here (creates
   `klaveriuzent-essential-ui-0.1.0.tgz`), then in the app folder
   `npm install ../ESSENTIAL_PROJECT/klaveriuzent-essential-ui-0.1.0.tgz`.

3. Load the CSS:
   - Apps **without Tailwind**: in `main.jsx` add `import '@klaveriuzent/essential-ui/style.css';`
   - Apps **with Tailwind v4**: in the main CSS, after `@import "tailwindcss";` add
     `@import "@klaveriuzent/essential-ui/tailwind.css";`

4. Import the components:

   ```jsx
   import { Button, Card, Table } from '@klaveriuzent/essential-ui';
   ```

React and React DOM (version 19) are not bundled, so the app keeps a single copy of React. Avoid
`npm install ../ESSENTIAL_PROJECT` (a symlink): the app can end up loading two copies of React, and components with
hooks will throw errors.

## Using it with AI assistants (MCP)

The [`mcp/`](mcp/) folder holds a local MCP server that gives AI assistants the component list, props tables,
example code, and guide pages. It reads the documentation directly, so it always matches.

- **Claude Code:** open it in this folder and approve the `essential-ui` server (set up in [`.mcp.json`](.mcp.json)).
- **VS Code:** set up in [`.vscode/mcp.json`](.vscode/mcp.json).
- **ChatGPT (Codex):** `codex mcp add essential-ui -- node <repo-path>/mcp/server.js`

How to set it up for other editors and from other projects is on the **Using with AI (MCP)** page of the
documentation.

## Folder structure

```
src/
├─ components/   one folder per component; index.js holds every export
├─ docs/         documentation site
│  ├─ demos/     examples per component (1 file = 1 example)
│  ├─ guides/    guide pages (Indonesian & English)
│  └─ pages.js   page list + props tables
├─ lib/          shared React helpers (overlay hooks, icon components, ...)
└─ library.js    library build entry
packages/core/   framework-free core package (@klaveriuzent/essential-ui-core)
└─ src/          theme (theme.css), tw / cx, icon shapes, locales, business logic
mcp/             MCP server for AI assistants
tests/           tests for logic without JSX (*.test.js)
```

## Adding a component or example

- **New example:** create a file in `src/docs/demos/<component>/`, for example `03-new-example.jsx`, starting with a
  `title`, `title.en`, `description`, and `description.en` comment. It shows up on the component's page right away.
- **New component:** create it in `src/components/`, export it from `src/components/index.js`, add an entry (title,
  group, props tables) to `src/docs/pages.js`, then create its demo folder.
- **Logic worth testing:** put it in a separate `.js` file without JSX, then add `tests/<name>.test.js`.

The full guide is on the **Getting Started** page of the documentation.
