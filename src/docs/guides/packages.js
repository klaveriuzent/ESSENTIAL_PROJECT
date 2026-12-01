/*
 * What each npm package in package.json is for, shown on the Getting Started page. Names and versions
 * are read from package.json itself (see PackageTable.jsx), so only the descriptions live here.
 * tests/packages.test.js fails when a package in package.json has no entry here, or the other way round.
 */
export const PACKAGE_INFO = {
  // runtime: installed in every app that uses ESSENTIAL UI
  react: {
    id: 'Library UI. Peer dependency: aplikasi memasangnya sendiri, jadi hanya ada satu salinan React.',
    en: 'The UI library. Peer dependency: the app installs it itself, so there is only one copy of React.',
  },
  'react-dom': {
    id: 'Menampilkan komponen React di browser. Peer dependency, sama seperti react.',
    en: 'Renders React components in the browser. Peer dependency, like react.',
  },
  'lucide-react': {
    id: 'Ikon di dalam komponen. Aplikasi juga bisa memakainya untuk ikonnya sendiri, mis. icon={<Bell />}.',
    en: 'Icons inside the components. Apps can use it for their own icons too, e.g. icon={<Bell />}.',
  },
  '@fontsource-variable/source-sans-3': {
    id: 'Font Source Sans 3, disimpan bersama aplikasi (tanpa memanggil Google Fonts).',
    en: 'The Source Sans 3 font, shipped with the app (no call to Google Fonts).',
  },

  // development only: building, docs, lint
  vite: {
    id: 'Server development dan build, untuk situs docs maupun library.',
    en: 'Development server and build, for both the docs site and the library.',
  },
  '@vitejs/plugin-react': {
    id: 'JSX dan Fast Refresh (perubahan kode tampil tanpa kehilangan state) di Vite.',
    en: 'JSX and Fast Refresh (code changes show without losing state) in Vite.',
  },
  tailwindcss: {
    id: 'Membuat CSS dari class Tailwind yang dipakai komponen.',
    en: 'Generates CSS from the Tailwind classes the components use.',
  },
  '@tailwindcss/vite': {
    id: 'Menghubungkan Tailwind ke Vite.',
    en: 'Connects Tailwind to Vite.',
  },
  eslint: {
    id: 'Memeriksa kode (npm run lint).',
    en: 'Checks the code (npm run lint).',
  },
  '@eslint/js': {
    id: 'Aturan dasar JavaScript yang direkomendasikan ESLint.',
    en: "ESLint's recommended JavaScript rules.",
  },
  'eslint-plugin-react-hooks': {
    id: 'Aturan hooks React: hook bersyarat, dependency effect yang terlewat.',
    en: "React's hook rules: conditional hooks, missing effect dependencies.",
  },
  globals: {
    id: 'Daftar variabel bawaan browser dan Node (window, document, process) untuk ESLint.',
    en: 'Lists of built-in browser and Node variables (window, document, process) for ESLint.',
  },
};

/**
 * Rows for the table: runtime packages (dependencies + peerDependencies) first, then the
 * development-only ones. react / react-dom are also devDependencies (for the docs site) but are
 * listed once, as runtime peers.
 */
export function packageRows(pkg) {
  const runtime = { ...pkg.peerDependencies, ...pkg.dependencies };
  const peer = new Set(Object.keys(pkg.peerDependencies ?? {}));
  const rows = Object.entries(runtime).map(([name, version]) => ({ name, version, runtime: true, peer: peer.has(name) }));
  for (const [name, version] of Object.entries(pkg.devDependencies ?? {})) {
    if (!(name in runtime)) rows.push({ name, version, runtime: false, peer: false });
  }
  return rows;
}
