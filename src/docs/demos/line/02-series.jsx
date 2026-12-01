/**
 * title: Beberapa garis
 * title.en: Several lines
 * description: colorField membuat satu garis per nilai. Tooltip menampilkan semua seri pada bulan yang disorot. Nilai yang kosong (null) memutus garis, jadi data yang belum ada tidak tampak seperti angka nol.
 * description.en: colorField draws one line per value. The tooltip lists every series for the hovered month. A missing value (null) breaks the line, so data that isn't there yet doesn't look like a zero.
 */
import { Line } from '@/components';
import { approvalDays } from '../column/_data.js';

export default function Demo() {
  return (
    <Line
      data={approvalDays}
      xField="month"
      yField="days"
      colorField="level"
      point
      meta={{ days: { formatter: (v) => `${v} d` } }}
      aria-label="Average approval time per level"
    />
  );
}
