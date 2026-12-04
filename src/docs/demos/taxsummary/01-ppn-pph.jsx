/**
 * title: PPN dan PPh 23
 * title.en: PPN (VAT) and PPh 23
 * description: TaxSummary menghitung dan menampilkan ringkasan pajak di kanan bawah dokumen. Harga belum termasuk PPN (default): PPN 11% dihitung dari harga setelah diskon. inclusive menganggap harga sudah termasuk PPN, sehingga harga sebelum PPN dan PPN dihitung balik. pph="23" memotong PPh 23 (2% dari harga sebelum PPN) dari jumlah yang dibayar. Tarif, DPP, dan pembulatan adalah opsi; aturan pajak yang berlaku tetap tanggung jawab aplikasi.
 * description.en: TaxSummary computes and shows the tax summary at the bottom right of a document. Prices exclude PPN (VAT) by default: PPN 11% is computed on the price after discount. inclusive treats prices as already including PPN, so the price before PPN and the PPN are worked back. pph="23" withholds PPh 23 (2% of the price before PPN) from the amount payable. Rates, DPP, and rounding are options; the applicable tax rules remain the app's responsibility.
 * control: inclusive = boolean
 * control: pph23 = boolean on
 * control: discount = boolean
 * control: rounding = round | floor | ceil
 */
import { TaxSummary } from '@/components';

const LOCALE = {
  subtotal: 'Subtotal',
  discount: 'Diskon',
  net: 'Harga sebelum PPN',
  dpp: 'DPP',
  ppn: 'PPN',
  total: 'Total',
  pph: 'PPh',
  payable: 'Jumlah dibayar',
  inWords: 'Terbilang',
  inclusiveNote: 'Harga sudah termasuk PPN',
};

// Jasa B: maintenance service from PT Alfa Komputer
const LINES = [
  { item: 'Jasa B', qty: 1, price: 12_500_000 },
  { item: 'Jasa C', qty: 3, price: 1_750_000 },
];

export default function Demo({ inclusive = false, pph23 = true, discount = false, rounding = 'round' }) {
  return (
    <TaxSummary
      lines={LINES}
      inclusive={inclusive}
      pph={pph23 ? '23' : undefined}
      discount={discount ? 0.05 : 0}
      discountType="percent"
      rounding={rounding}
      locale={LOCALE}
    />
  );
}
