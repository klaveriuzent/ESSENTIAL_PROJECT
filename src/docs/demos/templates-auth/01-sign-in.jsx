/**
 * title: Halaman masuk
 * title.en: Sign-in page
 * description: Halaman masuk siap salin tanpa bingkai aplikasi: panel merek di kiri (disembunyikan di layar sempit) dan Form di kanan dengan email kantor, kata sandi (Input.Password), Ingat saya, tautan lupa kata sandi, tombol Masuk yang berputar saat memeriksa, dan Masuk dengan SSO perusahaan. Kata sandi yang salah memunculkan Alert dengan sisa percobaan; setelah tiga kali salah, tombol Masuk dikunci sementara. Berhasil masuk menampilkan Result. Untuk mencoba, pakai kata sandi contoh123. Warna memakai token tema sehingga ikut mode gelap.
 * description.en: A ready-to-copy sign-in page without the app frame: a brand panel on the left (hidden on narrow screens) and a Form on the right with the work email, the password (Input.Password), Remember me, a forgot password link, a Sign in button that spins while checking, and Sign in with company SSO. A wrong password shows an Alert with the attempts left; after three wrong tries the Sign in button locks for a while. A successful sign-in shows a Result. To try it, use the password contoh123. Colors use the theme tokens, so it follows dark mode.
 * iframe: 720
 */
import { useState } from 'react';
import { Alert, Button, CheckCheckIcon, Checkbox, ConfigProvider, Form, Input, KeyRoundIcon, LockIcon, MailIcon, Result, ShieldCheckIcon, TimerIcon, idID, message } from '@/components';
import { COMMON_APP } from '../templates-common-shared/_menu.jsx';
import { COMPANY } from '../templates-common-shared/_data.js';

const MAX_TRIES = 3;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const FEATURES = [
  { icon: <CheckCheckIcon />, text: 'Setujui PR, PO, cuti, dan reimbursement dari satu kotak masuk' },
  { icon: <TimerIcon />, text: 'Pantau batas waktu persetujuan sebelum terlambat' },
  { icon: <ShieldCheckIcon />, text: 'Hak akses per peran dan riwayat setiap perubahan' },
];

/** Square logo mark drawn with plain shapes (replace with your own). */
function Logo({ className = '' }) {
  return (
    <span className={`flex size-10 items-center justify-center rounded-xl bg-primary text-lg font-bold text-white ${className}`} aria-hidden="true">
      PK
    </span>
  );
}

export default function Demo() {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [tries, setTries] = useState(0);
  const [user, setUser] = useState(null);
  const locked = tries >= MAX_TRIES;

  const signIn = async ({ email, password }) => {
    setLoading(true);
    // e.g. POST /api/login; a short wait stands in for it
    await wait(700);
    setLoading(false);
    if (password !== 'contoh123') {
      setTries((n) => n + 1);
      form.setFieldValue('password', '');
      return;
    }
    setUser(email);
  };

  return (
    <ConfigProvider locale={idID}>
      <div className="grid min-h-[max(720px,100vh)] bg-page text-ink lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] dark:bg-page-dark dark:text-ink-dark">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary-strong p-10 text-white lg:flex">
          <div className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-white/10" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-32 -left-16 size-96 rounded-full bg-white/[0.06]" aria-hidden="true" />
          <div className="relative flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-white text-lg font-bold text-primary-strong" aria-hidden="true">
              PK
            </span>
            <span className="text-lg font-semibold">{COMMON_APP}</span>
          </div>
          <div className="relative">
            <h2 className="text-3xl leading-tight font-semibold">Semua urusan kantor, satu tempat.</h2>
            <ul className="mt-8 grid gap-4">
              {FEATURES.map((f) => (
                <li key={f.text} className="flex items-start gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/15 [&_svg]:size-4" aria-hidden="true">
                    {f.icon}
                  </span>
                  <span className="pt-1 text-sm text-white">{f.text}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="relative text-xs text-white">© 2026 {COMPANY.name}</p>
        </aside>

        <main className="flex items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-sm">
            {user ? (
              <Result
                status="success"
                title="Berhasil masuk"
                subTitle={`Selamat datang kembali, ${user}.`}
                extra={
                  <Button type="primary" onClick={() => message.info('Buka dashboard')}>
                    Buka dashboard
                  </Button>
                }
              />
            ) : (
              <>
                <Logo className="mb-6 lg:hidden" />
                <h1 className="text-2xl font-semibold">Masuk ke {COMMON_APP}</h1>
                <p className="mt-1 mb-6 text-sm text-ink/70 dark:text-ink-dark/70">Gunakan email kantor dan kata sandi Anda.</p>

                {tries > 0 && (
                  <Alert
                    className="mb-4"
                    type={locked ? 'error' : 'warning'}
                    showIcon
                    message={locked ? 'Terlalu banyak percobaan' : 'Email atau kata sandi salah'}
                    description={locked ? 'Coba lagi dalam 5 menit, atau atur ulang kata sandi.' : `Sisa ${MAX_TRIES - tries} kali percobaan sebelum dikunci sementara.`}
                  />
                )}

                <Form form={form} layout="vertical" requiredMark={false} initialValues={{ email: 'hana.puspita@contoh.example', remember: true }} onFinish={signIn} disabled={loading}>
                  <Form.Item name="email" label="Email kantor" rules={[{ required: true, message: 'Isi email kantor' }, { type: 'email', message: 'Format email salah' }]}>
                    <Input prefix={<MailIcon />} autoComplete="username" placeholder="nama@contoh.example" size="large" />
                  </Form.Item>
                  <Form.Item name="password" label="Kata sandi" rules={[{ required: true, message: 'Isi kata sandi' }]} extra="Untuk mencoba: contoh123">
                    <Input.Password prefix={<LockIcon />} autoComplete="current-password" size="large" />
                  </Form.Item>
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                    <Form.Item name="remember" valuePropName="checked" noStyle>
                      <Checkbox>Ingat saya di perangkat ini</Checkbox>
                    </Form.Item>
                    <a href="#" className="text-sm font-medium text-primary-strong hover:underline dark:text-primary-light">
                      Lupa kata sandi?
                    </a>
                  </div>
                  <Button type="primary" htmlType="submit" size="large" block loading={loading} disabled={locked}>
                    Masuk
                  </Button>
                </Form>

                <div className="my-5 flex items-center gap-3 text-xs text-ink/65 dark:text-ink-dark/65">
                  <span className="h-px flex-1 bg-line dark:bg-line-dark" />
                  atau
                  <span className="h-px flex-1 bg-line dark:bg-line-dark" />
                </div>
                <Button size="large" block icon={<KeyRoundIcon />} onClick={() => message.info('Mengarahkan ke halaman SSO perusahaan…')}>
                  Masuk dengan SSO perusahaan
                </Button>

                <p className="mt-8 text-center text-xs text-ink/65 dark:text-ink-dark/65">
                  Butuh bantuan? Hubungi tim IT di ext. 1200 ·{' '}
                  <a href="#" className="text-primary-strong hover:underline dark:text-primary-light">
                    Kebijakan privasi
                  </a>
                </p>
              </>
            )}
          </div>
        </main>
      </div>
    </ConfigProvider>
  );
}
