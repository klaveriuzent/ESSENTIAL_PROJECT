/*
 * What each npm package in package.json is for, shown on the Getting Started page. Names and versions
 * are read from package.json itself (see PackageTable.jsx), so only the descriptions live here.
 * tests/docs/packages.test.js fails when a package in package.json has no entry here, or the other way round.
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
  '@klaveriuzent/essential-ui-core': {
    id: 'Inti ESSENTIAL UI tanpa framework: tema CSS, resep class, bentuk ikon, dan logika bisnis (pajak, rute persetujuan, filter, tanggal, tabel). Paket dari proyek ini sendiri, tanpa dependensi.',
    en: 'The framework-free core of ESSENTIAL UI: theme CSS, class recipes, icon shapes and business logic (tax, approval routing, filters, dates, tables). A package of this project itself, with no dependencies.',
  },
  '@fontsource-variable/source-sans-3': {
    id: 'Font Source Sans 3, disimpan bersama aplikasi (tanpa memanggil Google Fonts).',
    en: 'The Source Sans 3 font, shipped with the app (no call to Google Fonts).',
  },

  // development only: building, docs, lint
  'lucide-react': {
    id: 'Ikon tambahan di contoh docs, mis. icon={<Bell />}. Komponen tidak memakainya (bentuk ikonnya ada di paket core), jadi aplikasi tidak wajib memasangnya.',
    en: "Extra icons in the docs examples, e.g. icon={<Bell />}. The components don't use it (their icon shapes live in the core package), so apps don't have to install it.",
  },
  typescript: {
    id: 'Bahasa sumber kode komponen (mode strict). Memeriksa tipe, membuat JavaScript dan file tipe (.d.ts) paket yang dipublikasikan, dan memeriksa bahwa tipe itu bisa dipakai dari aplikasi TypeScript. Satu paket tanpa dependensi.',
    en: 'The language the components are written in (strict mode). Checks the types, writes the JavaScript and type files (.d.ts) of the published packages, and checks they work from a TypeScript app. A single package with no dependencies.',
  },
  '@types/react': {
    id: 'Tipe TypeScript untuk React, dipakai saat memeriksa tipe komponen React. Aplikasi TypeScript biasanya sudah memasangnya sendiri.',
    en: "TypeScript types for React, used when type-checking the React components. TypeScript apps usually install it themselves already.",
  },
  '@types/react-dom': {
    id: 'Tipe TypeScript untuk react-dom (portal, createRoot), pasangan @types/react.',
    en: 'TypeScript types for react-dom (portals, createRoot), the companion of @types/react.',
  },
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
  vue: {
    id: 'Vue 3, hanya untuk menguji paket Vue (packages/vue) dan membuat file tipenya. Aplikasi Vue memasang Vue sendiri; aplikasi React tidak memerlukannya.',
    en: 'Vue 3, only to test the Vue package (packages/vue) and write its type files. Vue apps install Vue themselves; React apps do not need it.',
  },
  oxlint: {
    id: 'Memeriksa kode (npm run lint), termasuk aturan hooks React. Ditulis dengan Rust: satu program jadi tanpa dependency lain.',
    en: "Checks the code (npm run lint), including React's hook rules. Written in Rust: one prebuilt program with no other dependencies.",
  },

  // development only: component tests (npm run test:render)
  vitest: {
    id: 'Menjalankan pengujian komponen (folder render/ di tests/react, tests/wc, dan tests/vue), memakai konfigurasi Vite yang sama dengan docs.',
    en: 'Runs the component tests (the render/ folders in tests/react, tests/wc and tests/vue), using the same Vite setup as the docs.',
  },
  'happy-dom': {
    id: 'DOM tiruan yang ringan untuk pengujian, jadi komponen bisa dirender tanpa browser.',
    en: 'A light simulated DOM for tests, so components render without a browser.',
  },
  '@testing-library/react': {
    id: 'Merender komponen di pengujian dan mencarinya seperti pengguna (lewat teks, label, peran).',
    en: 'Renders components in tests and finds elements the way a user would (by text, label, role).',
  },
  '@testing-library/dom': {
    id: 'Fungsi pencarian dasar yang dipakai @testing-library/react.',
    en: 'The base query functions used by @testing-library/react.',
  },
  '@testing-library/user-event': {
    id: 'Meniru ketikan, klik, dan tombol keyboard pengguna di pengujian.',
    en: 'Simulates user typing, clicks and key presses in tests.',
  },
  '@testing-library/jest-dom': {
    id: 'Pemeriksaan tambahan untuk DOM di pengujian, mis. toBeVisible dan toHaveAttribute.',
    en: 'Extra DOM checks in tests, e.g. toBeVisible and toHaveAttribute.',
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
