/**
 * title: Dasar
 * title.en: Basic
 * description: title dan value. Angka otomatis diberi pemisah ribuan; precision mengatur jumlah desimal, groupSeparator/decimalSeparator mengatur tanda pemisah.
 * description.en: title and value. Numbers get a thousands separator automatically; precision sets the decimal places, groupSeparator/decimalSeparator set the separators.
 */
import { Statistic } from '@/components';

export default function Demo() {
  return (
    <div className="grid gap-6 sm:grid-cols-3">
      <Statistic title="Active Vendors" value={1128} />
      <Statistic title="Spend (Rp)" value={3215700000} groupSeparator="." />
      <Statistic title="Average Lead Time (days)" value={4.256} precision={1} />
    </div>
  );
}
