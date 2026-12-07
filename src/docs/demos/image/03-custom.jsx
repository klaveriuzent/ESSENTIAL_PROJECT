/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames / styles mengatur bagian Image: root (kotak luar), img, placeholder, error, mask (lapisan saat disorot), preview (pratinjau layar penuh), toolbar. preview.mask mengganti isi lapisan sorot. className / style tetap untuk elemen img seperti sebelumnya.
 * description.en: classNames / styles style the Image parts: root (the outer box), img, placeholder, error, mask (the hover layer), preview (the full-screen viewer), toolbar. preview.mask replaces the hover layer content. className / style still go to the img as before.
 */
import { Image, ZoomInIcon } from '@/components';
import { HELMET_PHOTO } from './_photos.js';

export default function Demo() {
  return (
    <Image
      src={HELMET_PHOTO}
      alt="Safety helmet"
      width={240}
      height={160}
      preview={{ mask: <ZoomInIcon /> }}
      classNames={{ root: 'rounded-xl ring-1 ring-line dark:ring-line-dark', mask: 'bg-primary/40', toolbar: 'bg-black/60' }}
    />
  );
}
