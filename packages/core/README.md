# @klaveriuzent/essential-ui-core

The framework-free core of [ESSENTIAL UI](https://klaveriuzent.github.io/ESSENTIAL_PROJECT/): everything
that does not depend on a UI framework, as plain ES modules with **no dependencies**.

- **Theme:** `theme.css` (color, radius and spacing tokens, dark mode) and `tailwind.css` for Tailwind v4 apps
- **Classes:** `tw()` merges class layers so a later class wins for the same CSS property; `cx()`;
  `slots()` / `mergeProps()` for per-part customization (`classNames`, `styles`, `data-slot`); field recipes
- **Icons:** the shapes of the built-in icons (`icons.Check` = `[tag, attributes]` pairs on a 24x24 grid)
- **Texts:** locale packs `idID`, `enUS` and `mergeLocale()`
- **DOM helpers:** Esc layer stack, scroll lock and focus trap for overlays, screen breakpoints
- **Business logic:** Indonesian tax (`computeTax`), `terbilang`, approval matrix, filters, schema
  forms, flows, CSV / xlsx, table helpers

The React components (`@klaveriuzent/essential-ui`), the Web Components (`@klaveriuzent/essential-ui-wc`) and,
through them, the Vue and Blazor packages are built on it, with the same component names, props and part names.

## Install

The package is published to GitHub Packages. In the app's `.npmrc`:

```
@klaveriuzent:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

```bash
npm install @klaveriuzent/essential-ui-core
```

## Use

```js
import { computeTax, terbilang, tw } from '@klaveriuzent/essential-ui-core';
// or one module on its own
import { amountOf } from '@klaveriuzent/essential-ui-core/LineItems/lineItems.js';

computeTax(1_000_000, { ppnRate: 0.11 });
terbilang(1500); // 'Seribu lima ratus rupiah'
tw('px-4 py-2 rounded-md', 'p-0'); // 'rounded-md p-0'
```

```css
/* Tailwind v4 app */
@import "tailwindcss";
@import "@klaveriuzent/essential-ui-core/tailwind.css";
```

- ES modules only, no build step needed to read or audit the source (`src/`).
- Type declarations next to the JavaScript in `lib/`, checked against TypeScript with `strict` and `skipLibCheck: false`.
- No `eval`, no injected `<style>` or scripts: works under a strict Content Security Policy.

MIT License. Icon shapes from Lucide (ISC), see `THIRD_PARTY_NOTICES.md`.
