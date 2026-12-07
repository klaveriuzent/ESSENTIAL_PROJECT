/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian kode (root, cell untuk tiap kotak, separator). separator bisa satu isi untuk semua celah, atau fungsi untuk celah tertentu saja. mask menyembunyikan karakter yang sudah diketik. Setiap bagian bertanda data-slot (input-otp, input-otp-cell, ...) untuk CSS sendiri.
 * description.en: classNames and styles style the parts of the code (root, cell for each box, separator). separator can be one node for every gap, or a function for certain gaps only. mask hides the typed characters. Every part carries data-slot (input-otp, input-otp-cell, ...) for your own CSS.
 */
import { InputOTP } from '@/components';

export default function Demo() {
  return (
    <div className="grid gap-4">
      <InputOTP length={4} aria-label="PIN" mask separator="·" className="gap-3" classNames={{ cell: 'rounded-full', separator: 'text-primary dark:text-primary-light' }} />
      <InputOTP
        length={6}
        aria-label="Kode verifikasi"
        separator={(i) => (i === 2 ? '-' : null)}
        classNames={{ cell: 'rounded-none border-x-0 border-t-0' }}
        styles={{ cell: { fontSize: 22 } }}
      />
    </div>
  );
}
