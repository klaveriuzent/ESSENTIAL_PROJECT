/**
 * title: Variasi tampilan
 * title.en: Variants
 * description: variant mengganti tampilan. outlined (bawaan): nomor dalam kotak membulat dengan halaman aktif bergaris. pills: nomor halaman bulat dengan halaman aktif terisi warna primary. minimal: hanya teks "Page 3 of 12" di antara tombol Previous dan Next berlabel, cocok untuk tempat sempit dan layar HP. Teksnya bisa diterjemahkan lewat locale (prevText, nextText, pageOf).
 * description.en: variant changes the look. outlined (default): numbers in rounded squares with the current one outlined. pills: round page numbers with the current one filled in the primary color. minimal: only "Page 3 of 12" between labelled Previous and Next buttons, good for narrow places and phones. The texts can be translated through locale (prevText, nextText, pageOf).
 * control: variant = outlined | pills* | minimal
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
