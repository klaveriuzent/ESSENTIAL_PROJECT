/**
 * title: Lupa kata sandi
 * title.en: Forgot password
 * description: Atur ulang kata sandi dalam tiga langkah (Steps kecil): isi email kantor, masukkan kode 6 angka dari email lewat InputOTP (otomatis diperiksa saat kotak terakhir terisi, bisa kirim ulang), lalu kata sandi baru dengan daftar syarat yang tercentang saat diketik dan konfirmasi yang harus sama. Selesai menampilkan Result dengan tombol kembali ke halaman masuk. Kode untuk mencoba: 123456.
 * description.en: Resetting a password in three steps (small Steps): enter the work email, type the 6-digit code from the email in InputOTP (checked as soon as the last box is filled, with a resend link), then the new password with a list of rules that tick as you type and a confirmation that must match. When done a Result shows a button back to the sign-in page. Code to try: 123456.
 * iframe: 640
 */
import { useState } from 'react';
import { Alert, ArrowLeftIcon, Button, Card, CheckIcon, CircleIcon, ConfigProvider, Form, Input, InputOTP, MailIcon, Result, Steps, idID, message } from '@/components';
import { COMMON_APP } from '../templates-common-shared/_menu.jsx';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const RULES = [
  { text: 'Minimal 8 karakter', test: (v) => v.length >= 8 },
  { text: 'Ada huruf besar dan huruf kecil', test: (v) => /[A-Z]/.test(v) && /[a-z]/.test(v) },
  { text: 'Ada angka', test: (v) => /\d/.test(v) },
];

export default function Demo() {
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState('');

  const sendCode = async (v) => {
    setBusy(true);
    await wait(600);
    setBusy(false);
    setEmail(v.email);
    setStep(1);
  };
  const checkCode = async (value) => {
    setBusy(true);
    await wait(500);
    setBusy(false);
    if (value === '123456') setStep(2);
    else {
      setCodeError(true);
      setCode('');
    }
  };
  const savePassword = async () => {
    setBusy(true);
    await wait(600);
    setBusy(false);
    setStep(3);
  };

  const back = (
    <a href="#" className="inline-flex items-center gap-1 text-sm font-medium text-primary-strong hover:underline dark:text-primary-light">
      <ArrowLeftIcon className="size-4" aria-hidden="true" />
      Kembali ke halaman masuk
    </a>
  );

  return (
    <ConfigProvider locale={idID}>
      <div className="flex min-h-[max(640px,100vh)] items-center justify-center bg-page px-4 py-10 text-ink dark:bg-page-dark dark:text-ink-dark">
        <Card className="w-full max-w-md">
          {step === 3 ? (
            <Result
              status="success"
              title="Kata sandi sudah diganti"
              subTitle="Masuk lagi dengan kata sandi baru. Sesi di perangkat lain sudah dikeluarkan."
              extra={
                <Button type="primary" onClick={() => message.info('Buka halaman masuk')}>
                  Ke halaman masuk
                </Button>
              }
            />
          ) : (
            <>
              <p className="text-xs font-semibold tracking-wide text-primary-strong uppercase dark:text-primary-light">{COMMON_APP}</p>
              <h1 className="mt-1 text-xl font-semibold">Atur ulang kata sandi</h1>
              <Steps className="my-6" size="small" current={step} items={[{ title: 'Email' }, { title: 'Kode' }, { title: 'Kata sandi baru' }]} />

              {step === 0 && (
                <Form layout="vertical" requiredMark={false} onFinish={sendCode} disabled={busy}>
                  <p className="mb-4 text-sm text-ink/70 dark:text-ink-dark/70">Kami kirim kode 6 angka ke email kantor Anda.</p>
                  <Form.Item name="email" label="Email kantor" rules={[{ required: true, message: 'Isi email kantor' }, { type: 'email', message: 'Format email salah' }]}>
                    <Input prefix={<MailIcon />} autoComplete="username" placeholder="nama@contoh.example" />
                  </Form.Item>
                  <Button type="primary" htmlType="submit" block loading={busy}>
                    Kirim kode
                  </Button>
                </Form>
              )}

              {step === 1 && (
                <div className="grid gap-4">
                  <p className="text-sm text-ink/70 dark:text-ink-dark/70">
                    Kode dikirim ke <strong className="text-ink dark:text-ink-dark">{email}</strong>. Berlaku 10 menit. Untuk mencoba: 123456.
                  </p>
                  {codeError && <Alert type="error" showIcon message="Kode salah atau sudah kedaluwarsa. Periksa lagi email Anda." />}
                  <InputOTP
                    length={6}
                    type="numeric"
                    value={code}
                    disabled={busy}
                    aria-label="Kode verifikasi 6 angka"
                    onChange={(v) => {
                      setCode(v);
                      setCodeError(false);
                    }}
                    onComplete={checkCode}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <Button type="link" className="px-0" onClick={() => message.success(`Kode baru dikirim ke ${email}`)}>
                      Kirim ulang kode
                    </Button>
                    <Button type="link" className="px-0" onClick={() => setStep(0)}>
                      Ganti email
                    </Button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <Form layout="vertical" requiredMark={false} onFinish={savePassword} disabled={busy}>
                  <Form.Item
                    name="password"
                    label="Kata sandi baru"
                    rules={[{ required: true, message: 'Isi kata sandi baru' }, { validator: (_, v) => (!v || RULES.every((r) => r.test(v)) ? Promise.resolve() : Promise.reject(new Error('Kata sandi belum memenuhi syarat'))) }]}
                  >
                    <Input.Password autoComplete="new-password" onChange={(e) => setPassword(e.target.value)} />
                  </Form.Item>
                  <ul className="-mt-2 mb-4 grid gap-1 text-sm" aria-label="Syarat kata sandi">
                    {RULES.map((r) => {
                      const ok = r.test(password);
                      return (
                        <li key={r.text} className={`flex items-center gap-2 ${ok ? 'text-success-strong dark:text-success-light' : 'text-ink/70 dark:text-ink-dark/70'}`}>
                          {ok ? <CheckIcon className="size-4" aria-hidden="true" /> : <CircleIcon className="size-4" aria-hidden="true" />}
                          {r.text}
                          <span className="sr-only">{ok ? '(terpenuhi)' : '(belum)'}</span>
                        </li>
                      );
                    })}
                  </ul>
                  <Form.Item
                    name="confirm"
                    label="Ulangi kata sandi baru"
                    rules={[{ required: true, message: 'Ulangi kata sandi' }, ({ getFieldValue }) => ({ validator: (_, v) => (!v || v === getFieldValue('password') ? Promise.resolve() : Promise.reject(new Error('Kata sandi tidak sama'))) })]}
                  >
                    <Input.Password autoComplete="new-password" />
                  </Form.Item>
                  <Button type="primary" htmlType="submit" block loading={busy}>
                    Simpan kata sandi
                  </Button>
                </Form>
              )}

              <div className="mt-6 border-t border-line pt-4 text-center dark:border-line-dark">{back}</div>
            </>
          )}
        </Card>
      </div>
    </ConfigProvider>
  );
}
