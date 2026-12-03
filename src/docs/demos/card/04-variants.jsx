/**
 * title: Variasi tampilan
 * title.en: Variants
 * description: variant mengganti tampilan kartu. elevated (bawaan) memakai bayangan tanpa garis, outlined memakai garis tipis, borderless memakai bayangan ringan, filled berlatar abu lembut tanpa garis, accent memberi strip warna tebal di kiri dengan warna dari prop color (warna tema atau warna CSS apa saja).
 * description.en: variant changes the card's look. elevated (default) uses a shadow instead of a border, outlined uses a thin border, borderless a light shadow, filled has a soft grey background without a border, accent adds a thick colored strip on the left, colored by the color prop (a theme color or any CSS color).
 * control: variant = elevated | outlined | borderless | filled | accent*
 * control: color = primary | success | warning | danger
 */
import { Card } from '@/components';

export default function Demo({ variant = 'accent', color = 'primary' }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Card variant={variant} color={color} title="Purchase Requests" extra={<a href="#" className="text-primary dark:text-primary-light">View</a>}>
        72 requests this month, 12 still waiting for approval.
      </Card>
      <Card variant={variant} color={color} title="Budget" size="small">
        Rp 2,1 M of Rp 2,5 M used (84%).
      </Card>
      <Card variant={variant} color={color}>
        A card without a title: only the content area.
      </Card>
    </div>
  );
}
