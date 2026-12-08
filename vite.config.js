import process from 'node:process';
import { fileURLToPath, URL } from 'node:url';
import { defaultClientConditions, defaultServerConditions, defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Public path of the docs site: '/' locally, e.g. DOCS_BASE=/ESSENTIAL_PROJECT/ for a project page.
  base: process.env.DOCS_BASE || '/',
  plugins: [react(), tailwindcss()],
  resolve: {
    // `@/components` and `@/lib` = the React package's source (packages/react/src), e.g. import { Card } from '@/components';
    // any other `@/` = the docs site's src/ folder
    alias: [
      { find: /^@\/(components|lib)(?=\/|$)/, replacement: fileURLToPath(new URL('./packages/react/src/$1', import.meta.url)) },
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
    ],
    // the repo reads the core, Web Components and Vue packages from their TypeScript source (src/); apps get lib/
    conditions: ['essential-ui-source', ...defaultClientConditions],
  },
  ssr: { resolve: { conditions: ['essential-ui-source', ...defaultServerConditions] } },
  build: {
    rolldownOptions: {
      // index.html = docs site, preview.html = demo page inside the iframe
      input: { main: 'index.html', preview: 'preview.html' },
      output: {
        // React in its own long-cached chunk; every demo is already its own chunk (lazy, see src/docs/demos.js).
        codeSplitting: {
          groups: [{ name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ }],
        },
      },
    },
  },
});
