# Catatan migrasi TypeScript (status per 7 Desember 2026)

Catatan kerja untuk melanjutkan migrasi. Hapus file ini kalau migrasi sudah selesai.

## Ringkasan

| Bagian | Status |
| --- | --- |
| Paket core (`packages/core`) | Selesai. 95 file `.ts`, strict, 0 error, tanpa `any`. Hasil build di `lib/`. |
| Paket Web Components (`packages/wc`) | Selesai. Semua file `.ts`, strict, 0 error, tanpa `any`. Props dan event diperiksa saat build. |
| Paket Vue (`packages/vue`) | Selesai. `.ts`, strict, 0 error. Tipe publik (`lib/index.d.ts`) tanpa `any`. |
| Paket React (`src/components`, `src/lib`) | **Sedang dikerjakan.** File sudah `.tsx`/`.ts` dan semua tes lulus, tapi tipenya belum lengkap (3.919 error dari `npx tsc -p .`). |
| Versi | 0.4.1 di semua paket. **Belum dirilis** (tanpa tag, tanpa paket di registry). |

Semua pemeriksaan lulus saat catatan ini ditulis: lint, tes unit, tes render, build docs, `build:lib`, `build:vue`,
tes Blazor. Pemeriksaan tipe React (`npx tsc -p .`) belum dijalankan oleh tes atau CI. Itu baru ditambahkan
setelah React selesai.

## Cara kerja di repo (sudah berlaku)

- Di dalam repo, Vite dan Node membaca langsung sumber `.ts` paket core/wc/vue lewat kondisi export
  `essential-ui-source`, jadi tidak perlu build saat develop atau tes. Pengguna paket mendapat `lib/` (JavaScript + `.d.ts`).
- Flag Node untuk itu ada di `scripts/node-flags.mjs`. Skrip npm sudah memakainya. `node mcp/server.js` menyalakan
  ulang dirinya dengan flag itu.
- Build per paket: `node scripts/build-ts.mjs <core|wc|vue>` (tsc, lalu impor `.ts` di `.d.ts` ditulis ulang ke `.js`).
- wc: properti elemen ditulis sebagai `declare` di kelasnya. Jangan pakai field biasa: field biasa menutupi
  properti runtime. `scripts/wc-types.mjs` memeriksa props (303) dan event (39) terhadap `static props` / `static events`.
- Vue: tipe publik dibuat oleh `scripts/vue-types.mjs` dari metadata komponen (props, v-model, tipe detail event).

## React: sudah sampai mana

1. Sudah:
   - semua file `src/components` dan `src/lib` diganti nama ke `.tsx`/`.ts`, dan semua impor (docs, tes, skrip) ikut diperbarui;
   - `tsconfig.json` di root untuk pemeriksaan tipe React;
   - `@types/react` dan `@types/react-dom` 19.3.0 (devDependency, versi exact).
2. Fondasi (dikerjakan satu agen, dihentikan di tengah jalan):
   - Sudah bertipe (0 error): `ConfigProvider/*`, `src/lib/*`, `Button/Button.tsx` (sisa 2 error).
   - Setengah jalan: `Form/Form.tsx` (55 error), `Form/context.ts` (1 error).
   - Belum: `Input/*` (13 error), `index.ts` (ekspor tipe).
3. Belum: 95 komponen lain. Rencana pembagian ke ~8 agen paralel, sekitar 4 ribu baris per agen:
   - Chart + Descriptions, Statistic, Progress, Timeline, Steps
   - Table, EditableGrid, Pagination, Transfer, Tree, TreeSelect, LineItems, TaxSummary, ThreeWayMatch
   - FlowDiagram, ApprovalMatrix, ApprovalFlow, ApprovalInbox, KanbanBoard, DiffViewer, CommentThread
   - DatePicker, TimePicker, Calendar, Scheduler, Select, AutoComplete, Cascader, TagInput
   - InputNumber, CurrencyInput, InputOTP, Checkbox, Radio, Switch, Slider, Rate, ColorPicker, Upload, Signature,
     SchemaForm, FilterBar, SmartFilter, ImportWizard
   - Modal, Drawer, Popover, Popconfirm, Tooltip, Dropdown, Message, Notification, NotificationCenter, BottomSheet,
     Tour, ReasonModal, FloatButton, SwipeAction, PullToRefresh, LoadingBar, Spin, Skeleton, Watermark
   - AdminLayout, AppHeader, AppSidebar, AppFooter, Breadcrumb, Tabs, Collapse, Card, Grid, Space, Splitter, Avatar,
     Badge, Tag, Alert, Empty, Result, Image, Carousel, QRCode, Barcode, AmountInWords
   - SlaBadge, BudgetMeter, VendorScorecard, DocumentHeader, PrintLayout, AISuggestion, AISummary, ExtractReview
4. Penutup setelah semua komponen bertipe:
   - tipe publik React diambil dari kode (deklarasi tsc), menggantikan `types/index.d.ts` buatan
     `scripts/gen-types.mjs` dari tabel docs (sumber 221 `any`);
   - tes yang membandingkan props tiap komponen dengan tabel API di `src/docs/pages.js`;
   - `npx tsc -p .` dimasukkan ke tes/CI.

### Aturan untuk mengetik komponen React

- `export interface <Nama>Props` di file komponen, dengan nama yang sama seperti di `types/index.d.ts` sekarang. Isinya semua
  prop yang dipakai dan yang ada di tabel docs, bertipe tepat (tanpa `any`), dengan keterangan singkat dari tabel docs.
- Prop yang diteruskan ke elemen DOM (`...rest`): `extends Omit<React.XxxHTMLAttributes<...>, kunci yang didefinisikan ulang>`.
- `classNames` / `styles` per bagian: pakai tipe bantu di `ConfigProvider/componentProps.ts`.
- Komponen yang meneruskan data (Table, Select, Tree, Transfer, Kanban, ...) dibuat generic. Callback yang menerima
  baris ditulis dengan sintaks method (`{ f(row: Row): R }['f']`), supaya callback aplikasi dengan tipe barisnya sendiri tetap diterima.
- `verbatimModuleSyntax` aktif: impor yang hanya tipe **wajib** `import type`. Kalau tidak, Vite menyisakan impor
  runtime dan modulnya rusak.
- Tidak boleh mengubah perilaku, nilai default, class, atau output DOM. Demo di `src/docs` tetap JSX.
- Cek: `npx tsc -p . 2>&1 | grep "^src/components/<Folder>/"`, `npm run test:render`, `npm run lint`.

## Merilis 0.4.1 nanti

1. Di `CHANGELOG.md`: ubah `## [0.4.1]` menjadi `## [0.4.1] - YYYY-MM-DD`, hapus kalimat "Not released yet: ...", dan ubah
   tautan `[0.4.1]` di bawah menjadi `.../releases/tag/v0.4.1`.
2. Ikuti `RELEASING.md` (tag `v0.4.1`, workflow rilis memeriksa semua versi sama).
