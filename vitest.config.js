// Render / interaction tests: components mounted in a simulated DOM (happy-dom) and driven with
// Testing Library. Only tests/render/*.test.jsx; the plain helper tests stay on node --test.
// Run them with `npm run test:render` (tests/render/run.mjs explains why not plain `vitest run`).
import { fileURLToPath, URL } from 'node:url';
import { defaultClientConditions, defaultServerConditions } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    // one copy of Vue for the tests and the workspace's Vue package (two copies break refs and events)
    dedupe: ['vue'],
    // the repo reads the core, Web Components and Vue packages from their TypeScript source (src/); apps get lib/
    conditions: ['essential-ui-source', ...defaultClientConditions],
  },
  ssr: { resolve: { conditions: ['essential-ui-source', ...defaultServerConditions] } },
  test: {
    server: { deps: { inline: ['vue', /@vue\//, '@klaveriuzent/essential-ui-vue'] } },
    environment: 'happy-dom',
    include: ['tests/render/**/*.test.jsx', 'tests/wc/**/*.test.js', 'tests/vue/**/*.test.js'],
    setupFiles: ['tests/render/setup.js'],
    restoreMocks: true,
  },
});
