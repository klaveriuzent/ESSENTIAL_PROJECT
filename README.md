# ESSENTIAL UI

**Bahasa Indonesia** · [English](README.en.md)

Kumpulan komponen React (Tailwind CSS v4) untuk aplikasi web internal: dashboard, master data, form transaksi,
approval, dan laporan. Kerangka halaman admin, tabel, form, grafik, dan komponen alur kerja seperti ApprovalFlow,
KanbanBoard, dan FlowDiagram sudah tersedia. Satu aplikasi baru tidak perlu membangunnya dari nol.

- **Lebih dari 90 komponen React**: Layout, Navigasi, Input Data, Tampilan Data, Bisnis, dan Umpan Balik.
- **Bukan hanya React.** Paket Web Components (`<eui-*>`) untuk HTML biasa, ASP.NET, Angular, Vue, Svelte,
  Laravel, dan Django, serta paket Blazor. Lihat [Paket](#paket).
- **Tanpa library UI besar.** Dibangun langsung di atas React dan Tailwind CSS. Grafik digambar dengan SVG
  sendiri dan ikon yang dibutuhkan komponen sudah termasuk, jadi paket yang perlu diawasi sedikit.
- **Mode gelap** dan warna tema yang bisa diganti dari satu file.
- **Dokumentasi dua bahasa** (Indonesia / Inggris) dengan contoh yang bisa dicoba dan kodenya tinggal disalin.
- **Server MCP** supaya asisten AI di editor bisa membaca dokumentasinya saat menulis kode.

## Paket

ESSENTIAL UI tersedia dalam beberapa paket dengan tampilan, nama komponen, prop, dan bagian yang sama. Pilih sesuai
framework aplikasi Anda; detail, contoh per framework, dan dukungan tiap komponen ada di halaman
[Framework & Paket](https://klaveriuzent.github.io/ESSENTIAL_PROJECT/#/frameworks).

| Paket | Untuk | Registry | Versi | Status |
|---|---|---|---|---|
| `@klaveriuzent/essential-ui` | React (dan Preact lewat `preact/compat`): semua komponen | npm (GitHub Packages) | 0.3.0 | Stabil |
| `@klaveriuzent/essential-ui-core` | Inti tanpa framework: tema, ikon, teks bahasa, logika bisnis | npm (GitHub Packages) | 0.3.0 | Stabil |
| [`@klaveriuzent/essential-ui-wc`](packages/wc/README.md) | Web Components `<eui-*>`: HTML biasa, ASP.NET Razor Pages / MVC, Angular, Vue, Svelte, Laravel, Django, HTMX | npm (GitHub Packages) | 0.3.0 | Baru |
| [`Klaveriuzent.EssentialUI.Blazor`](packages/blazor/README.md) | Blazor: komponen Razor bertipe (`EuiButton`, `EuiTable`, ...) | NuGet (GitHub Packages) | 0.3.0 | Baru |
| Vue 3, Angular, Svelte | Paket khusus, dengan urutan itu | npm | - | Direncanakan |

Sampai paket khusus rilis, Angular, Vue, dan Svelte memakai Web Components. Aplikasi mobile native tidak termasuk
cakupan. Versi di tabel ini diperiksa test terhadap file paketnya (`tests/frameworks.test.js`).

## Arah pengembangan

Ke depan cakupannya diperluas, tetap khusus untuk aplikasi web:

- **Paket khusus Vue 3, Angular, dan Svelte**, dengan urutan itu (sampai rilis: pakai Web Components).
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

`.mcp.json` dan `.vscode/mcp.json` di repo ini sengaja kosong, jadi tambahkan servernya sendiri:

- **Claude Code:** di folder ini jalankan `claude mcp add essential-ui -- node mcp/server.js`, lalu cek dengan `/mcp`.
- **VS Code:** isi `.vscode/mcp.json` dengan server `essential-ui` (`"command": "node"`, `"args": ["mcp/server.js"]`) atau pakai perintah **MCP: Add Server**.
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
packages/wc/     Web Components <eui-*> (@klaveriuzent/essential-ui-wc)
packages/blazor/ komponen Blazor (Klaveriuzent.EssentialUI.Blazor)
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
