/**
 * title: Dasar
 * title.en: Basic
 * description: title untuk judul dan extra untuk isi di kanan judul, misalnya link "More". size="small" membuat kartu lebih rapat.
 * description.en: title for the heading and extra for content on its right, such as a "More" link. size="small" makes the card more compact.
 */
import { Card } from '@/components';

export default function Demo() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card title="Purchasing Summary" extra={<a href="#" className="text-primary dark:text-primary-light">More</a>}>
        150 purchase requests this month, 53% already converted to POs.
      </Card>
      <Card size="small" title="Small card" extra={<a href="#" className="text-primary dark:text-primary-light">More</a>}>
        Same content, tighter spacing.
      </Card>
    </div>
  );
}
