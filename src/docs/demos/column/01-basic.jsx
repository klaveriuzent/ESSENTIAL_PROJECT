/**
 * title: Dasar
 * title.en: Basic
 * description: data berisi baris biasa; xField memilih kategori, yField memilih nilai. Lebarnya mengikuti wadah. Arahkan kursor (atau fokus lalu tekan panah kiri/kanan) untuk melihat nilainya. label menampilkan angka di atas batang; loading meredupkan grafik terakhir selama data dimuat.
 * description.en: data holds plain rows; xField picks the category, yField the value. The width follows the container. Hover (or focus and press the left/right arrows) to read the values. label shows the value above each column; loading dims the last drawing while data loads.
 * control: label = boolean
 * control: loading = boolean
 */
import { Column } from '@/components';
import { requestsPerMonth } from './_data.js';

export default function Demo({ label = false, loading = false }) {
  return (
    <Column
      data={requestsPerMonth}
      xField="month"
      yField="requests"
      meta={{ requests: { alias: 'Purchase requests' } }}
      label={label}
      loading={loading}
      aria-label="Purchase requests per month"
    />
  );
}
