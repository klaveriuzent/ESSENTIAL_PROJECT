// Web Components bundle: npm run build in packages/wc (or npm run build:wc at the root) -> packages/wc/dist/
//   essential-ui-wc.js   every element and the core it needs, in one ES module, for pages without a
//                        bundler: <script type="module" src=".../essential-ui-wc.js"></script>
//   style.css            prebuilt CSS (Tailwind reset + the utilities the elements use)
// Apps with a bundler import the source modules (packages/wc/src) instead and share the core package.
import { fileURLToPath, URL } from 'node:url';
import { defaultClientConditions, defaultServerConditions, defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // paths below (outDir dist/) are relative to this package, also when built from the project root
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [tailwindcss()],
  resolve: {
    // the repo reads the core, Web Components and Vue packages from their TypeScript source (src/); apps get lib/
    conditions: ['essential-ui-source', ...defaultClientConditions],
  },
  ssr: { resolve: { conditions: ['essential-ui-source', ...defaultServerConditions] } },
  publicDir: false,
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    minify: true,
    cssMinify: true,
    lib: {
      entry: { 'essential-ui-wc': fileURLToPath(new URL('./build-entry.js', import.meta.url)) },
      formats: ['es'],
      cssFileName: 'style',
    },
    // module comments in the bundle name files from the project root (packages/core/src/...), the same
    // whether the build starts here (npm run build) or at the root
    rolldownOptions: { cwd: fileURLToPath(new URL('../..', import.meta.url)) },
  },
});
