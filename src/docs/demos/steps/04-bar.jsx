/**
 * title: Bar dan titik
 * title.en: Bar and dots
 * description: type="bar" menampilkan setiap langkah sebagai potongan satu batang progres dengan keterangan "Step N" kecil dan judul di bawahnya; langkah yang sedang berjalan terisi setengah, status error menjadi merah. stepLabel mengganti keterangannya, mis. ke Bahasa Indonesia. progressDot memakai titik kecil sebagai pengganti lingkaran bernomor.
 * description.en: type="bar" shows each step as a segment of one progress bar with a small "Step N" caption and the title below; the current step is half filled and an error status turns red. stepLabel changes the caption, e.g. into Indonesian. progressDot uses small dots instead of numbered circles.
 * control: look = bar* | dots | default
 * control: current = 0 | 1 | 2* | 3
 * control: error = boolean
 */
import { Steps } from '@/components';

const items = [
  { title: 'Request', description: 'PR created' },
  { title: 'Approval', description: 'Department head' },
  { title: 'Purchase order', description: 'Sent to vendor' },
  { title: 'Received', description: 'Goods receipt' },
];

export default function Demo({ look = 'bar', current = '2', error = false }) {
  return (
    <Steps
      type={look === 'bar' ? 'bar' : 'default'}
      progressDot={look === 'dots'}
      current={Number(current)}
      status={error ? 'error' : 'process'}
      items={items}
    />
  );
}
