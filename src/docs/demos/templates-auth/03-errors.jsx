/**
 * title: Halaman error 403, 404, dan 500
 * title.en: 403, 404 and 500 error pages
 * description: Halaman error di dalam bingkai aplikasi, memakai Result dengan status 403, 404, atau 500 (pilih lewat tombol di atas contoh). 403 menjelaskan peran pengguna dan halaman yang dituju, dengan tombol Minta akses yang mengirim permintaan ke administrator. 404 memberi pencarian halaman dan tautan ke halaman yang sering dibuka. 500 punya tombol Coba lagi yang berputar saat memuat ulang dan kode referensi untuk dilaporkan ke tim IT. Bingkai aplikasi memakai templates-shared/_shell.jsx dengan menu dari templates-common-shared/_menu.jsx.
 * description.en: Error pages inside the app frame, using Result with status 403, 404 or 500 (pick one with the buttons above the example). 403 explains the user's role and the page they tried to open, with a Request access button that sends a request to the administrator. 404 offers a page search and links to pages people often open. 500 has a Try again button that spins while reloading and a reference code to report to the IT team. The app frame uses templates-shared/_shell.jsx with the menu from templates-common-shared/_menu.jsx.
 * control: status = 403 | 404* | 500
 * iframe: 680
 */
import { useState } from 'react';
import { Button, Card, ChartColumnIcon, ConfigProvider, CopyIcon, GaugeIcon, HouseIcon, InboxIcon, Input, Result, RotateCwIcon, SearchIcon, SendIcon, idID, message } from '@/components';
import { CommonShell } from '../templates-common-shared/_menu.jsx';
import { NOW, formatDateTime } from '../templates-common-shared/_data.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const POPULAR = [
  { icon: <GaugeIcon />, label: 'Dashboard' },
  { icon: <InboxIcon />, label: 'Persetujuan' },
  { icon: <ChartColumnIcon />, label: 'Laporan pembelian' },
];
const REFERENCE = 'ERR-20261204-0912-7F3A';
const home = (
  <Button type="primary" icon={<HouseIcon />} onClick={() => message.info('Kembali ke beranda')}>
    Kembali ke beranda
  </Button>
);

function Forbidden() {
  const [sent, setSent] = useState(false);
  return (
    <Result
      status="403"
      title="Anda tidak punya akses ke halaman ini"
      subTitle="Halaman Pengguna & hak akses hanya untuk peran Administrator. Peran Anda saat ini: Staf Gudang."
      extra={
        <>
          {home}
          <Button
            icon={<SendIcon />}
            disabled={sent}
            onClick={() => {
              setSent(true);
              message.success('Permintaan akses dikirim ke Hana Puspita (Administrator)');
            }}
          >
            {sent ? 'Permintaan terkirim' : 'Minta akses'}
          </Button>
        </>
      }
    >
      <p className="text-sm">Permintaan akses dikirim ke administrator lewat email. Anda mendapat notifikasi setelah diputuskan.</p>
    </Result>
  );
}

function NotFound() {
  const [q, setQ] = useState('');
  return (
    <Result status="404" title="Halaman tidak ditemukan" subTitle="Alamatnya mungkin salah ketik, atau halamannya sudah dipindah." extra={home}>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) message.info(`Mencari "${q.trim()}"`);
        }}
      >
        <Input value={q} onChange={(e) => setQ(e.target.value)} prefix={<SearchIcon />} allowClear placeholder="Cari halaman atau nomor dokumen" aria-label="Cari halaman atau nomor dokumen" />
        <Button htmlType="submit">Cari</Button>
      </form>
      <p className="mt-4 mb-2 text-xs font-semibold tracking-wide text-ink/65 uppercase dark:text-ink-dark/65">Sering dibuka</p>
      <ul className="grid gap-1 sm:grid-cols-3">
        {POPULAR.map((p) => (
          <li key={p.label}>
            <a href="#" className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-primary-strong hover:bg-primary/[0.07] dark:text-primary-light dark:hover:bg-primary/15 [&_svg]:size-4">
              {p.icon}
              {p.label}
            </a>
          </li>
        ))}
      </ul>
    </Result>
  );
}

function ServerError() {
  const [loading, setLoading] = useState(false);
  return (
    <Result
      status="500"
      title="Terjadi kesalahan di server"
      subTitle="Ini bukan karena Anda. Data yang sudah disimpan aman; coba lagi beberapa saat lagi."
      extra={
        <>
          <Button
            type="primary"
            icon={<RotateCwIcon />}
            loading={loading}
            onClick={async () => {
              setLoading(true);
              await wait(900);
              setLoading(false);
              message.error('Server masih bermasalah. Coba lagi beberapa menit lagi.');
            }}
          >
            Coba lagi
          </Button>
          <Button icon={<HouseIcon />} onClick={() => message.info('Kembali ke beranda')}>
            Kembali ke beranda
          </Button>
        </>
      }
    >
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-ink/65 dark:text-ink-dark/65">Kode referensi</dt>
        <dd className="flex flex-wrap items-center gap-2 font-mono">
          {REFERENCE}
          <Button
            size="small"
            type="text"
            icon={<CopyIcon />}
            aria-label="Salin kode referensi"
            onClick={() => {
              navigator.clipboard?.writeText(REFERENCE).catch(() => {});
              message.success('Kode referensi disalin');
            }}
          />
        </dd>
        <dt className="text-ink/65 dark:text-ink-dark/65">Waktu</dt>
        <dd>{formatDateTime(NOW)}</dd>
      </dl>
      <p className="mt-2 text-sm">Bila terus terjadi, kirim kode ini ke tim IT di ext. 1200.</p>
    </Result>
  );
}

const PAGES = {
  403: { active: 'users', title: 'Akses ditolak', page: <Forbidden />, user: { name: 'Teguh Wibowo', description: 'Staf Gudang' } },
  404: { active: '', title: 'Halaman tidak ditemukan', page: <NotFound /> },
  500: { active: 'report', title: 'Kesalahan server', page: <ServerError /> },
};

export default function Demo({ status = '404' }) {
  const p = PAGES[status];
  return (
    <ConfigProvider locale={idID}>
      <CommonShell key={status} active={p.active} title={p.title} breadcrumb={[{ title: p.title }]} {...(p.user ? { user: p.user } : {})}>
        <Card>{p.page}</Card>
      </CommonShell>
    </ConfigProvider>
  );
}
