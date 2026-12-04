/**
 * title: Rapor satu vendor
 * title.en: One vendor's scorecard
 * description: Skor tiap kriteria (skala 1–5, max) digabung dengan bobotnya menjadi skor 0–100 dan nilai A–D (grades bisa diganti). Kriteria yang belum dinilai tidak ikut dihitung. history menampilkan tren skor per periode dan perubahannya dari periode sebelumnya.
 * description.en: Each criterion's score (1–5 scale, max) is combined with its weight into a 0–100 score and an A–D grade (grades can be changed). Criteria not scored yet are left out. history shows the score trend per period and the change from the previous one.
 * control: vendor = stm | sk | ajs
 */
import { VendorScorecard } from '@/components';
import { CRITERIA, LOCALE, VENDORS } from './_data.js';

export default function Demo({ vendor = 'stm' }) {
  return <VendorScorecard className="mx-auto max-w-lg" vendor={VENDORS.find((v) => v.key === vendor)} criteria={CRITERIA} locale={LOCALE} />;
}
