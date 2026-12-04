/**
 * title: Bandingkan vendor
 * title.en: Compare vendors
 * description: VendorScorecard.Compare menyusun beberapa vendor dari skor tertinggi, dengan nilai terbaik di tiap kriteria ditandai hijau, skor total, nilai, peringkat, dan tren mini. onSelect membuat baris bisa diklik (atau Enter), mis. untuk membuka rapor vendor itu.
 * description.en: VendorScorecard.Compare lists several vendors from the highest score, with the best value per criterion marked green, the overall score, grade, rank, and a small trend. onSelect makes rows clickable (or Enter), e.g. to open that vendor's scorecard.
 */
import { message, VendorScorecard } from '@/components';
import { CRITERIA, LOCALE, VENDORS } from './_data.js';

export default function Demo() {
  return <VendorScorecard.Compare className="mx-auto max-w-5xl" vendors={VENDORS} criteria={CRITERIA} locale={LOCALE} onSelect={(v) => message.info(`Buka rapor ${v.name}`)} />;
}
