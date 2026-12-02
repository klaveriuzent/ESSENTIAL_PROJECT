/**
 * title: Loading, tanpa garis, dan hover
 * title.en: Loading, borderless, and hover
 * description: loading menampilkan placeholder selama data dimuat. bordered={false} memakai bayangan ringan (bordered memberi garis tipis). hoverable memberi efek saat kursor di atas kartu.
 * description.en: loading shows a placeholder while data loads. bordered={false} uses a light shadow (bordered gives a thin border). hoverable adds an effect when the pointer is over the card.
 * control: loading = boolean on
 */
import { Card } from '@/components';

export default function Demo({ loading = true }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Card title="Loading" loading={loading}>
        Data has arrived.
      </Card>
      <Card title="Borderless" bordered={false}>
        Uses a shadow instead of a border.
      </Card>
      <Card title="Hoverable" hoverable>
        Move the pointer over this card.
      </Card>
    </div>
  );
}
