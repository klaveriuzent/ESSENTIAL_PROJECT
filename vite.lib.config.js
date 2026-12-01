// Library build: npm run build:lib -> lib/
//   essential-ui.js  components (ES module; react, react-dom and lucide-react stay external)
//   style.css        prebuilt CSS for apps without Tailwind
//   tailwind.css     for Tailwind v4 apps: theme tokens + @source pointing at essential-ui.js
//   theme.css        the shared tokens (imported by tailwind.css)
import { readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const TAILWIND_ENTRY = `/*
 * ESSENTIAL UI for Tailwind v4 apps. In the app's main CSS:
 *   @import "tailwindcss";
 *   @import "essential-project/tailwind.css";
 * Your Tailwind then also generates the classes used inside the components.
 */
@import "./theme.css";
@source "./essential-ui.js";
`;

/** Copies theme.css and writes tailwind.css next to the bundle. */
function tailwindEntry() {
  return {
    name: 'essential-tailwind-entry',
    generateBundle() {
      const theme = readFileSync(new URL('./src/theme.css', import.meta.url), 'utf8');
      this.emitFile({ type: 'asset', fileName: 'theme.css', source: theme });
      this.emitFile({ type: 'asset', fileName: 'tailwind.css', source: TAILWIND_ENTRY });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), tailwindEntry()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  publicDir: false,
  build: {
    outDir: 'lib',
    emptyOutDir: true,
    sourcemap: true,
    // Keep readable code: apps minify it again in their own build.
    minify: false,
    cssMinify: true,
    lib: {
      entry: fileURLToPath(new URL('./src/library.js', import.meta.url)),
      formats: ['es'],
      fileName: () => 'essential-ui.js',
      cssFileName: 'style',
    },
    rolldownOptions: {
      // Shared with the app: never bundle a second React, icon set or font copy.
      external: (id) => /^(react|react-dom|lucide-react|@fontsource-variable)(\/|$)/.test(id),
    },
  },
});
