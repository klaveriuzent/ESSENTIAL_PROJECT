import { A, C, CodeBlock, H2, H3, Note, OL, P, Table, UL } from './ui.jsx';

export default function Memulai() {
  return (
    <>
      <H2>Prasyarat</H2>
      <P>Pasang aplikasi berikut di komputer sebelum memulai:</P>
      <Table
        head={['Aplikasi', 'Versi', 'Keterangan']}
        rows={[
          [
            <A href="https://nodejs.org">Node.js</A>,
            <>
              22 LTS atau lebih baru
              <br />
              <span className="text-gray-500">(minimal 20.19)</span>
            </>,
            'Wajib. Menjalankan Vite dan mengelola paket. npm sudah ikut terpasang bersama Node.js.',
          ],
          [<A href="https://git-scm.com">Git</A>, 'Terbaru', 'Disarankan, untuk menyimpan riwayat perubahan kode.'],
          [<A href="https://code.visualstudio.com">VS Code</A>, 'Terbaru', 'Disarankan sebagai editor kode.'],
          ['Browser', 'Chrome / Edge / Firefox terbaru', 'Untuk melihat hasil.'],
        ]}
      />
      <P>Cek versi yang sudah terpasang lewat terminal:</P>
      <CodeBlock>{`node -v   # harus v20.19 atau lebih baru
npm -v
git --version`}</CodeBlock>

      <H3>Extension VS Code yang disarankan</H3>
      <UL>
        <li>
          <b>Tailwind CSS IntelliSense</b>: saran otomatis dan pratinjau warna untuk class Tailwind.
        </li>
        <li>
          <b>ESLint</b> dan <b>Prettier</b>: menjaga kerapian kode.
        </li>
      </UL>

      <H2>Menjalankan project</H2>
      <OL>
        <li>Buka folder project di terminal.</li>
        <li>
          Pasang semua paket (cukup sekali, atau setiap kali <C>package.json</C> berubah):
        </li>
      </OL>
      <CodeBlock>npm install</CodeBlock>
      <OL>
        <li value={3}>Jalankan dokumentasi ini. Browser akan terbuka otomatis:</li>
      </OL>
      <CodeBlock>npm run dev</CodeBlock>
      <P>Perintah lain yang tersedia:</P>
      <Table
        head={['Perintah', 'Fungsi']}
        rows={[
          [<C>npm run dev</C>, 'Menjalankan dokumentasi dengan reload otomatis saat kode diubah.'],
          [<C>npm run build</C>, <>Membuat versi statis di folder <C>dist/</C> untuk dipasang di server.</>],
          [<C>npm run preview</C>, <>Melihat hasil <C>build</C> sebelum dipasang.</>],
        ]}
      />

      <H2>Struktur folder</H2>
      <CodeBlock>{`src/
├─ components/        ← satu folder per komponen
│  ├─ AdminLayout/     ← kerangka halaman + useAdminLayout
│  ├─ AppHeader/
│  ├─ AppSidebar/
│  ├─ AppFooter/
│  ├─ Alert/
│  ├─ Avatar/
│  ├─ Badge/
│  ├─ Button/
│  ├─ Card/
│  ├─ Breadcrumb/  Checkbox/  Collapse/  DatePicker/  Descriptions/  Drawer/  Dropdown/  Form/  Input/  InputNumber/  Modal/  Pagination/  Popconfirm/  Popover/  Progress/  Radio/  Select/  Skeleton/  Steps/  Switch/  Tabs/  Timeline/  Tooltip/  Upload/
│  ├─ Table/           ← tabel data (urut, filter + baris filter)
│  ├─ Statistic/
│  └─ index.js         ← semua export
├─ docs/               ← situs dokumentasi ini
│  ├─ demos/<komponen>/ ← contoh-contoh (1 file = 1 contoh)
│  ├─ guides/          ← halaman panduan (versi Indonesia & Inggris)
│  ├─ i18n.jsx         ← pengaturan bahasa docs (ID / EN)
│  └─ pages.js         ← daftar halaman + tabel API
├─ lib/cx.js           ← helper penggabung class
└─ index.css           ← Tailwind + token warna`}</CodeBlock>

      <H2>Pemakaian dasar</H2>
      <P>
        Import komponen lewat alias <C>@/</C> (menunjuk ke folder <C>src/</C>):
      </P>
      <CodeBlock>{`import { Card, Statistic } from '@/components';
import { ClipboardList } from 'lucide-react';

export default function Dashboard() {
  return (
    <>
      <Card><Statistic title="Purchase Request" value={150} prefix={<ClipboardList />} /></Card>
      <Card title="Summary">Card content</Card>
    </>
  );
}`}</CodeBlock>

      <H3>Mengubah warna tema</H3>
      <P>
        Semua warna ada di <C>src/index.css</C> pada bagian <C>@theme</C>. Misalnya, ganti{' '}
        <C>--color-primary</C> untuk mengubah warna utama di semua komponen.
      </P>

      <H2>Menambah ke dokumentasi</H2>
      <UL>
        <li>
          <b>Contoh baru:</b> buat file di <C>src/docs/demos/&lt;komponen&gt;/</C>, misalnya{' '}
          <C>03-new-example.jsx</C>, diawali komentar <C>title</C>, <C>title.en</C>, <C>description</C>, dan{' '}
          <C>description.en</C>. File itu otomatis muncul di halaman komponennya.
        </li>
        <li>
          <b>Komponen baru:</b> buat komponennya di <C>src/components/</C>, tambahkan satu entri di{' '}
          <C>src/docs/pages.js</C> (judul, grup, tabel API), lalu buat folder demonya. Teks yang bisa
          diterjemahkan ditulis sebagai <C>{"{ id: '...', en: '...' }"}</C>.
        </li>
      </UL>

      <Note type="warning" title="Error EBUSY saat npm install / uninstall di Windows?">
        Biasanya ada program yang masih membuka folder di dalam <C>node_modules</C>, misalnya terminal yang
        sedang berada di folder itu atau server <C>npm run dev</C> yang masih berjalan. Tutup program tersebut,
        lalu ulangi perintahnya.
      </Note>
    </>
  );
}
