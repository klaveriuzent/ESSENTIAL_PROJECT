// Web Components build: npm run build:wc -> packages/wc/dist/
//   essential-ui-wc.js   every element and the core it needs, in one ES module, for pages without a
//                        bundler: <script type="module" src=".../essential-ui-wc.js"></script>
//   style.css            prebuilt CSS (Tailwind reset + the utilities the elements use)
// Apps with a bundler import the source modules (packages/wc/src) instead and share the core package.
import { fileURLToPath, URL } from 'node:url';
import { defaultClientConditions, defaultServerConditions, defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [tailwindcss()],
  resolve: {
    // the repo reads the core, Web Components and Vue packages from their TypeScript source (src/); apps get lib/
    conditions: ['essential-ui-source', ...defaultClientConditions],
  },
  ssr: { resolve: { conditions: ['essential-ui-source', ...defaultServerConditions] } },
  publicDir: false,
  build: {
    outDir: 'packages/wc/dist',
    emptyOutDir: true,
    sourcemap: false,
    minify: true,
    cssMinify: true,
    lib: {
      entry: { 'essential-ui-wc': fileURLToPath(new URL('./packages/wc/build-entry.js', import.meta.url)) },
      formats: ['es'],
      cssFileName: 'style',
    },
  },
});
