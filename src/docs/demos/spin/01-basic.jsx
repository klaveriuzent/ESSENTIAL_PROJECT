/**
 * title: Ukuran dan membungkus konten
 * title.en: Sizes and wrapping content
 * description: Spin berdiri sendiri dalam tiga ukuran. Bungkus konten dengan Spin untuk menutupinya selama dimuat; tip menambah teks, delay menunda munculnya putaran supaya tidak berkedip saat data cepat selesai.
 * description.en: Spin stands alone in three sizes. Wrap content in Spin to cover it while it loads; tip adds text, delay holds the spinner back so it does not flash when data loads quickly.
 * control: loading = boolean on
 */
import { Alert, Spin } from '@/components';

export default function Demo({ loading = true }) {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-8">
        <Spin size="small" />
        <Spin />
        <Spin size="large" />
      </div>
      <Spin spinning={loading} tip="Loading vendor data..." delay={300}>
        <Alert
          type="info"
          message="PT Sinar Jaya"
          description="Office supplies vendor since 2019. 42 purchase orders this year, on-time delivery 96%."
        />
      </Spin>
    </div>
  );
}
