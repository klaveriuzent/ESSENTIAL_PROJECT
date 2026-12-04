/**
 * title: Dasar
 * title.en: Basic
 * description: Klik gambar untuk membuka pratinjau layar penuh: perbesar/perkecil (tombol, roda mouse, atau klik dua kali), geser saat diperbesar, putar, balik, dan Esc untuk menutup. Selama dimuat tampil kotak abu berdenyut (placeholder); bila gagal dimuat, fallback dipakai, dan tanpa fallback tampil kotak "tidak tersedia". preview={false} mematikan pratinjau.
 * description.en: Click an image to open the full-screen preview: zoom in / out (buttons, mouse wheel, or double-click), drag when zoomed, rotate, flip, and Esc to close. While loading a pulsing grey box shows (placeholder); when it fails, fallback is used, and without one a "not available" box shows. preview={false} turns the preview off.
 */
import { useEffect, useState } from 'react';
import { Button, Image } from '@/components';
import { FALLBACK_PHOTO, HELMET_PHOTO } from './_photos.js';

export default function Demo() {
  // the third image gets its source a moment later, to show the loading placeholder
  const [late, setLate] = useState(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    setLate(null);
    const t = setTimeout(() => setLate(HELMET_PHOTO), 1500);
    return () => clearTimeout(t);
  }, [round]);

  const caption = 'mt-1.5 text-center text-xs text-ink/60 dark:text-ink-dark/60';
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap justify-center gap-5">
        <figure>
          <Image src={HELMET_PHOTO} alt="Helm safety kelas E" width={180} height={120} rootClassName="rounded-lg" />
          <figcaption className={caption}>Pratinjau</figcaption>
        </figure>
        <figure>
          <Image src="data:image/png;base64,rusak" fallback={FALLBACK_PHOTO} alt="Foto barang yang gagal dimuat" width={180} height={120} rootClassName="rounded-lg" />
          <figcaption className={caption}>Gagal dimuat → fallback</figcaption>
        </figure>
        <figure>
          <Image key={round} src={late ?? undefined} alt="Helm safety, dimuat lambat" width={180} height={120} rootClassName="rounded-lg" />
          <figcaption className={caption}>Sedang dimuat</figcaption>
        </figure>
        <figure>
          <Image src="data:image/png;base64,rusak" alt="Foto tanpa fallback" width={180} height={120} rootClassName="rounded-lg" />
          <figcaption className={caption}>Tanpa fallback</figcaption>
        </figure>
      </div>
      <Button size="small" onClick={() => setRound((r) => r + 1)}>
        Muat ulang gambar ketiga
      </Button>
    </div>
  );
}
