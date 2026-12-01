/**
 * title: Beberapa seri
 * title.en: Several series
 * description: colorField memecah data menjadi seri dengan warna tetap per seri. Tanpa stack, seri berdampingan; dengan stack, seri ditumpuk dan label menampilkan totalnya. Klik item legenda untuk menyembunyikan seri.
 * description.en: colorField splits the data into series, each with a fixed color. Without stack the series sit side by side; with stack they are stacked and label shows the total. Click a legend item to hide that series.
 * control: stack = boolean
 * control: label = boolean
 */
import { Column } from '@/components';
import { requestsByDept } from './_data.js';

export default function Demo({ stack = false, label = false }) {
  return (
    <Column
      data={requestsByDept}
      xField="month"
      yField="requests"
      colorField="dept"
      stack={stack}
      label={label}
      aria-label="Purchase requests per month by department"
    />
  );
}
