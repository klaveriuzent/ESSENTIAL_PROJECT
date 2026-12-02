/**
 * title: Beberapa seri
 * title.en: Several series
 * description: colorField memecah data menjadi seri; stack menumpuknya sehingga panjang batang menunjukkan total.
 * description.en: colorField splits the data into series; stack piles them up so the bar length shows the total.
 * control: stack = boolean on
 * control: label = boolean
 */
import { Bar } from '@/components';
import { ordersByVendor } from '../column/_data.js';

export default function Demo({ stack = true, label = false }) {
  return (
    <Bar
      data={ordersByVendor}
      xField="orders"
      yField="vendor"
      colorField="status"
      stack={stack}
      label={label}
      aria-label="Orders per vendor by delivery status"
    />
  );
}
