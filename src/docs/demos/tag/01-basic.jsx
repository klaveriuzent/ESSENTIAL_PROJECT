/**
 * title: Warna dan ikon
 * title.en: Colors and icons
 * description: color menerima nama status (success, processing, error, warning, default), warna tema, warna bernama seperti blue atau purple, atau warna CSS apa saja (latar solid). icon menaruh ikon di depan teks; bordered={false} menghapus garis tepi.
 * description.en: color takes a status name (success, processing, error, warning, default), a theme color, a named color such as blue or purple, or any CSS color (solid background). icon puts an icon before the text; bordered={false} removes the border.
 */
import { CircleCheck, CircleX, Clock, Loader2 } from 'lucide-react';
import { Tag } from '@/components';

export default function Demo() {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Tag color="success" icon={<CircleCheck />}>Approved</Tag>
        <Tag color="processing" icon={<Loader2 className="animate-spin" />}>In review</Tag>
        <Tag color="warning" icon={<Clock />}>Pending</Tag>
        <Tag color="error" icon={<CircleX />}>Rejected</Tag>
        <Tag>Draft</Tag>
      </div>
      <div className="flex flex-wrap gap-2">
        {['blue', 'geekblue', 'cyan', 'green', 'lime', 'gold', 'orange', 'volcano', 'red', 'magenta', 'purple', 'gray'].map((c) => (
          <Tag key={c} color={c}>
            {c}
          </Tag>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Tag color="#0d6efd">#0d6efd</Tag>
        <Tag color="#6f42c1">Capex</Tag>
        <Tag color="green" bordered={false}>No border</Tag>
        <Tag color="red" bordered={false}>Urgent</Tag>
      </div>
    </div>
  );
}
