# ESSENTIAL UI

**Bahasa Indonesia** · [English](README.en.md)

Kumpulan komponen React (Tailwind CSS v4) untuk aplikasi web internal: dashboard, master data, form transaksi,
approval, dan laporan. Kerangka halaman admin, tabel, form, grafik, dan komponen alur kerja seperti ApprovalFlow,
KanbanBoard, dan FlowDiagram sudah tersedia. Satu aplikasi baru tidak perlu membangunnya dari nol.

- **61 komponen** dalam satu paket: Layout, Navigasi, Input Data, Tampilan Data, dan Umpan Balik.
- **Tanpa library UI besar.** Dibangun langsung di atas React dan Tailwind CSS. Grafik digambar dengan SVG
  sendiri dan ikon yang dibutuhkan komponen sudah termasuk, jadi paket yang perlu diawasi sedikit.
- **Mode gelap** dan warna tema yang bisa diganti dari satu file.
- **Dokumentasi dua bahasa** (Indonesia / Inggris) dengan contoh yang bisa dicoba dan kodenya tinggal disalin.
- **Server MCP** supaya asisten AI di editor bisa membaca dokumentasinya saat menulis kode.

## Arah pengembangan

Ke depan cakupannya diperluas, tetap khusus untuk aplikasi web:

- **Lintas framework:** modul yang tidak terikat pada React, sehingga bisa dipakai bersama framework JavaScript
  lain dan alat build seperti Vite.
- **Pemanggilan API:** fungsi bawaan untuk memanggil endpoint, termasuk token login, penanganan error dan timeout,
  serta pembatalan permintaan, tanpa perlu paket HTTP tersendiri.

## Menjalankan dokumentasi

Butuh [Node.js](https://nodejs.org) 22.13 atau lebih baru (disarankan 24 LTS).

```bash
npm install
npm run dev      # membuka dokumentasi di browser
```

Dokumentasi berisi semua komponen, tabel props, dan contohnya. Mulai dari halaman **Pengantar** dan **Memulai**.

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Dokumentasi dengan reload otomatis |
| `npm run build` | Build dokumentasi statis ke `dist/` |
| `npm run build:lib` | Build library ke `lib/` |
| `npm run pack:lib` | Build library lalu bungkus jadi `klaveriuzent-essential-ui-x.y.z.tgz` |
| `npm test` | Test di folder `tests/` (test runner bawaan Node) |
| `npm run lint` | Cek kode dengan Oxlint |
| `npm run check` | Lint, test, dan build sekaligus; jalankan sebelum commit |
| `npm run mcp` | Menjalankan server MCP untuk asisten AI |

## Memakai di aplikasi lain

Dokumentasi online: https://klaveriuzent.github.io/ESSENTIAL_PROJECT/

1. Pasang paketnya dari GitHub Packages. Di folder aplikasi, buat file `.npmrc`:

   ```
   @klaveriuzent:registry=https://npm.pkg.github.com
   //npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
   ```

   `GITHUB_TOKEN` adalah token GitHub dengan izin `read:packages` (wajib walaupun repo publik). Lalu:

   ```bash
   npm install @klaveriuzent/essential-ui
   ```

2. Atau tanpa registry, dari file paket: di folder ini jalankan `npm run pack:lib` (menghasilkan
   `klaveriuzent-essential-ui-0.1.0.tgz`), lalu di folder aplikasi
   `npm install ../ESSENTIAL_PROJECT/klaveriuzent-essential-ui-0.1.0.tgz`.

3. Muat CSS-nya:
   - Aplikasi **tanpa Tailwind**: di `main.jsx` tambahkan `import '@klaveriuzent/essential-ui/style.css';`
   - Aplikasi **dengan Tailwind v4**: di CSS utama, setelah `@import "tailwindcss";` tambahkan
     `@import "@klaveriuzent/essential-ui/tailwind.css";`

4. Import komponennya:

   ```jsx
   import { Button, Card, Table } from '@klaveriuzent/essential-ui';
   ```

React dan React DOM (versi 19) tidak ikut dibundel, jadi aplikasi tetap memakai satu salinan React. Hindari
`npm install ../ESSENTIAL_PROJECT` (symlink): aplikasi bisa memuat dua salinan React sehingga komponen yang memakai
hook akan error.

## Pakai dengan asisten AI (MCP)

Folder [`mcp/`](mcp/) berisi server MCP lokal yang memberi asisten AI akses ke daftar komponen, tabel props, contoh
kode, dan halaman panduan. Datanya dibaca langsung dari dokumentasi, jadi selalu sama.

- **Claude Code:** buka di folder ini lalu setujui server `essential-ui` (sudah diatur di [`.mcp.json`](.mcp.json)).
- **VS Code:** sudah diatur di [`.vscode/mcp.json`](.vscode/mcp.json).
- **ChatGPT (Codex):** `codex mcp add essential-ui -- node <path-repo>/mcp/server.js`

Cara memasang untuk editor lain dan dari project lain ada di halaman **Pakai dengan AI (MCP)** di dokumentasi.

## Struktur folder

```
src/
├─ components/   satu folder per komponen; index.js berisi semua export
├─ docs/         situs dokumentasi
│  ├─ demos/     contoh per komponen (1 file = 1 contoh)
│  ├─ guides/    halaman panduan (Indonesia & Inggris)
│  └─ pages.js   daftar halaman + tabel props
├─ lib/          helper React bersama (hook overlay, komponen ikon, ...)
└─ library.js    entry untuk build library
packages/core/   paket inti tanpa framework (@klaveriuzent/essential-ui-core)
└─ src/          tema (theme.css), tw / cx, bentuk ikon, locale, logika bisnis
mcp/             server MCP untuk asisten AI
tests/           test untuk logika tanpa JSX (*.test.js)
```

## Menambah komponen atau contoh

- **Contoh baru:** buat file di `src/docs/demos/<komponen>/`, misalnya `03-contoh-baru.jsx`, diawali komentar
  `title`, `title.en`, `description`, dan `description.en`. Contoh langsung muncul di halaman komponennya.
- **Komponen baru:** buat di `src/components/`, ekspor dari `src/components/index.js`, tambahkan entri (judul,
  grup, tabel props) di `src/docs/pages.js`, lalu buat folder demonya.
- **Logika yang perlu dites:** pisahkan ke file `.js` tanpa JSX, lalu tambahkan `tests/<nama>.test.js`.

Panduan lengkapnya ada di halaman **Memulai** pada dokumentasi.
