/**
 * title: Kode verifikasi
 * title.en: Verification code
 * description: Satu kotak per karakter. Mengetik pindah ke kotak berikutnya, Backspace kembali, panah kiri/kanan berpindah kotak, dan menempel (paste) kode mengisi semua kotak sekaligus. onChange menerima kode sebagai string, onComplete dipanggil sekali saat semua kotak terisi. type="numeric" (bawaan) hanya menerima angka dan memunculkan keyboard angka di HP. Coba kode 123456.
 * description.en: One box per character. Typing moves to the next box, Backspace goes back, the left / right arrows move between boxes, and pasting a code fills every box at once. onChange receives the code as a string, onComplete is called once all boxes are filled. type="numeric" (the default) accepts digits only and brings up the number keyboard on phones. Try the code 123456.
 * control: size = small | middle* | large
 */
import { useState } from 'react';
import { Button, InputOTP } from '@/components';

export default function Demo({ size = 'middle' }) {
  const [code, setCode] = useState('');
  const [result, setResult] = useState(null);

  return (
    <div className="mx-auto flex max-w-sm flex-col items-center gap-3 text-center">
      <div>
        <p className="font-medium">Konfirmasi approval PO-2412-018</p>
        <p className="text-sm text-ink/65 dark:text-ink-dark/65">Masukkan 6 digit kode yang dikirim ke email Anda.</p>
      </div>
      <InputOTP
        size={size}
        value={code}
        onChange={(v) => {
          setCode(v);
          setResult(null);
        }}
        onComplete={(v) => setResult(v === '123456')}
        status={result === false ? 'error' : undefined}
        aria-label="Kode verifikasi"
      />
      <p className={`min-h-5 text-sm ${result === false ? 'text-danger' : 'text-success'}`}>{result === null ? '' : result ? 'Kode benar, PO disetujui.' : 'Kode salah, coba lagi.'}</p>
      <Button size="small" type="link" onClick={() => setCode('')}>
        Kosongkan
      </Button>
    </div>
  );
}
