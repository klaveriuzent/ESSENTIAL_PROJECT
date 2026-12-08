// Library build of the React package: npm run build:lib (from the project root) -> packages/react/lib/
//   essential-ui.js      main entry: re-exports every component (import { Button } from '@klaveriuzent/essential-ui')
//   components/**, lib/** one ES module per source file (preserved modules), so apps only load what they import
//   <Name>.js / .d.ts    per-component deep entries (import Button from '@klaveriuzent/essential-ui/Button')
//   style.css            prebuilt CSS for apps without Tailwind
//   tailwind.css         for Tailwind v4 apps: theme tokens + @source pointing at the emitted modules
//   theme.css            the shared tokens (a copy of the core package's theme.css, imported by tailwind.css)
// react, react-dom and the core package (@klaveriuzent/essential-ui-core) stay external; icons are built in. Modules that use React get a 'use client'
// directive, so they work as client components in server-rendering frameworks.
import { readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import { defaultClientConditions, defaultServerConditions, defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const ENTRY = 'essential-ui';

const TAILWIND_ENTRY = `/*
 * ESSENTIAL UI for Tailwind v4 apps. In the app's main CSS:
 *   @import "tailwindcss";
 *   @import "@klaveriuzent/essential-ui/tailwind.css";
 * Your Tailwind then also generates the classes used inside the components.
 */
@import "./theme.css";
@source "./components";
@source "./lib";
@source "../../essential-ui-core/src";
`;

/** Copies theme.css and writes tailwind.css next to the bundle. */
function tailwindEntry() {
  return {
    name: 'essential-tailwind-entry',
    generateBundle() {
      const theme = readFileSync(new URL('../core/src/theme.css', import.meta.url), 'utf8');
      this.emitFile({ type: 'asset', fileName: 'theme.css', source: theme });
      this.emitFile({ type: 'asset', fileName: 'tailwind.css', source: TAILWIND_ENTRY });
    },
  };
}

/** Adds 'use client' to every emitted module whose source uses React (.jsx / .tsx or imports react). */
function clientDirectivePlugin() {
  const clientIds = new Set();
  const USES_REACT = /\bfrom\s*['"]react(-dom)?(\/[\w-]+)?['"]/;
  return {
    name: 'essential-use-client',
    transform(code, id) {
      const file = id.split('?')[0];
      if (/[\\/]src[\\/]/.test(file) && (/\.(jsx|tsx)$/.test(file) || USES_REACT.test(code))) clientIds.add(file);
      return null;
    },
    renderChunk(code, chunk) {
      if (!chunk.moduleIds.some((id) => clientIds.has(id.split('?')[0]))) return null;
      // Same line as the first statement, so source map lines stay put.
      return { code: `'use client';${code}`, map: null };
    },
  };
}

/**
 * Writes lib/<Name>.js (+ .d.ts) for each component default export in src/components/index.ts,
 * re-exporting straight from the component module: import Button from '@klaveriuzent/essential-ui/Button'.
 */
function deepEntries() {
  return {
    name: 'essential-deep-entries',
    generateBundle(_, bundle) {
      const src = readFileSync(new URL('./src/components/index.ts', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
      for (const m of src.matchAll(/export\s*\{([^}]*)\}\s*from\s*'\.\/([^']+)\.tsx'/g)) {
        const parts = m[1].split(',').map((p) => p.trim()).filter(Boolean);
        const def = parts.find((p) => /^default\s+as\s+/.test(p));
        if (!def) continue;
        const name = def.split(/\s+as\s+/)[1];
        const others = parts.filter((p) => p !== def).map((p) => p.split(/\s+as\s+/).pop());
        // Look the file up by source module: names can get a suffix (LineItems.tsx next to lineItems.ts).
        const srcPath = `/src/components/${m[2]}.tsx`;
        const chunk = Object.values(bundle).find((c) => c.type === 'chunk' && c.facadeModuleId?.replace(/\\/g, '/').endsWith(srcPath));
        if (!chunk) this.error(`deep entry ${name}: no module emitted for ${srcPath}`);
        const target = chunk.fileName;
        this.emitFile({
          type: 'asset',
          fileName: `${name}.js`,
          source: `export { ${['default', ...parts].join(', ')} } from './${target}';\n`,
        });
        this.emitFile({
          type: 'asset',
          fileName: `${name}.d.ts`,
          source: `export { ${[`${name} as default`, name, ...others].join(', ')} } from '../types/index.js';\n`,
        });
      }
    },
  };
}

export default defineConfig({
  // paths below (outDir lib/) are relative to this package, also when built from the project root
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [react(), tailwindcss(), tailwindEntry(), clientDirectivePlugin(), deepEntries()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    // the repo reads the core, Web Components and Vue packages from their TypeScript source (src/); apps get lib/
    conditions: ['essential-ui-source', ...defaultClientConditions],
  },
  ssr: { resolve: { conditions: ['essential-ui-source', ...defaultServerConditions] } },
  publicDir: false,
  build: {
    outDir: 'lib',
    emptyOutDir: true,
    // no source maps in the package: apps do not need them, and they doubled its size
    sourcemap: false,
    // Keep readable code: apps minify it again in their own build.
    minify: false,
    cssMinify: true,
    lib: {
      entry: { [ENTRY]: fileURLToPath(new URL('./src/library.js', import.meta.url)) },
      formats: ['es'],
      cssFileName: 'style',
    },
    rolldownOptions: {
      // Shared with the app: never bundle a second React or font copy.
      external: (id) => /^(react|react-dom|@fontsource-variable|@klaveriuzent\/essential-ui-core)(\/|$)/.test(id),
      output: {
        preserveModules: true,
        preserveModulesRoot: 'src',
        entryFileNames: (chunk) => (chunk.isEntry && /[\\/]src[\\/]library\.js$/.test(chunk.facadeModuleId ?? '') ? `${ENTRY}.js` : '[name].js'),
      },
    },
  },
});
