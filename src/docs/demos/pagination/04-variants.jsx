/**
 * title: Variasi tampilan
 * title.en: Variants
 * description: variant mengganti tampilan. pills (bawaan): nomor halaman bulat dengan halaman aktif terisi warna primary. outlined: nomor kotak dengan halaman aktif bergaris. minimal: hanya teks "Page 3 of 12" di antara tombol Previous dan Next berlabel, cocok untuk tempat sempit dan layar HP. Teksnya bisa diterjemahkan lewat locale (prevText, nextText, pageOf).
 * description.en: variant changes the look. pills (default): round page numbers with the current one filled in the primary color. outlined: square numbers with the current one outlined. minimal: only "Page 3 of 12" between labelled Previous and Next buttons, good for narrow places and phones. The texts can be translated through locale (prevText, nextText, pageOf).
 * control: variant = pills* | outlined | minimal
 * control: size = default* | small
 */
import { Pagination } from '@/components';

const indonesian = { prevText: 'Sebelumnya', nextText: 'Berikutnya', pageOf: (c, n) => `Halaman ${c} dari ${n}` };

export default function Demo({ variant = 'pills', size = 'default' }) {
  return (
    <div className="space-y-4">
      <Pagination variant={variant} size={size} total={120} defaultCurrent={3} align="start" showSizeChanger={false} />
      {variant === 'minimal' && <Pagination variant="minimal" size={size} total={120} defaultCurrent={3} align="start" locale={indonesian} />}
    </div>
  );
}
