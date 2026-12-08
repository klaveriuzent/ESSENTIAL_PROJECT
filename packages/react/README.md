# @klaveriuzent/essential-ui

[ESSENTIAL UI](https://klaveriuzent.github.io/ESSENTIAL_PROJECT/) for **React**: more than 90 components for
business apps such as purchasing, approvals and dashboards (Table, Form, Select, DatePicker, ApprovalFlow,
LineItems, TaxSummary, charts, ...), built on Tailwind CSS v4.

- **Typed**: written in strict TypeScript; the declarations ship with the package (`types/`). Data components are
  generic (`Table<Row>`, `Select<Option>`, `Form<Values>`), and every props type is exported
  (`import type { TableColumn } from '@klaveriuzent/essential-ui'`).
- **Customizable per part**: `classNames`, `styles` and `data-slot` on every component, defaults per component
  through `ConfigProvider`, and a theme made of CSS variables (dark mode included).
- **Two languages**: Indonesian and English texts (`idID`, `enUS`), switchable at runtime.
- **Works with or without Tailwind**: a prebuilt `style.css`, or `tailwind.css` for Tailwind v4 apps.
- **Server rendering**: modules that use React carry `'use client'`.

The same library is also available as Web Components (`@klaveriuzent/essential-ui-wc`), for Vue
(`@klaveriuzent/essential-ui-vue`) and for Blazor (`Klaveriuzent.EssentialUI.Blazor`), all built on
`@klaveriuzent/essential-ui-core`.

## Install

The package is published to GitHub Packages. In the app's `.npmrc`:

```
@klaveriuzent:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

`GITHUB_TOKEN` is a GitHub token with the `read:packages` scope (required even though the repository is public).

```bash
npm install @klaveriuzent/essential-ui
```

React 19 is a peer dependency. The package brings `@klaveriuzent/essential-ui-core` with it.

## Use

```jsx
import '@klaveriuzent/essential-ui/style.css'; // apps without Tailwind
import { Button, Card } from '@klaveriuzent/essential-ui';

export default function App() {
  return (
    <Card title="Purchase request PR-0012">
      <Button type="primary">Approve</Button>
    </Card>
  );
}
```

Apps with Tailwind v4 skip `style.css`; in the main CSS, after `@import "tailwindcss";` add:

```css
@import "@klaveriuzent/essential-ui/tailwind.css";
```

One component on its own: `import Button from '@klaveriuzent/essential-ui/Button';`.

Theme, language and defaults for the whole app:

```jsx
import { ConfigProvider, enUS } from '@klaveriuzent/essential-ui';

<ConfigProvider locale={enUS} theme={{ primary: '#7c3aed' }} components={{ Button: { shape: 'round' } }}>
  <App />
</ConfigProvider>;
```

## Docs

Every component, with live examples and its API table:
[klaveriuzent.github.io/ESSENTIAL_PROJECT](https://klaveriuzent.github.io/ESSENTIAL_PROJECT/).
Changes per version: [CHANGELOG.md](https://github.com/klaveriuzent/ESSENTIAL_PROJECT/blob/main/CHANGELOG.md).

## License

MIT. Third-party notices are in `THIRD_PARTY_NOTICES.md`.
