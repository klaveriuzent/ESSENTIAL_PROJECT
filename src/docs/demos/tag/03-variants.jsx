/**
 * title: Variasi tampilan
 * title.en: Variants
 * description: variant mengganti tampilan tag. filled (bawaan), outlined, solid, dan dot: titik berwarna di depan teks tanpa kotak, paling ringan untuk kolom status di tabel yang padat. Warna preset dan warna CSS bebas berlaku di semua variant.
 * description.en: variant changes the tag's look. filled (default), outlined, solid, and dot: a colored dot before plain text with no box, the lightest option for status columns in busy tables. Preset colors and free CSS colors work in every variant.
 * control: variant = filled | outlined | solid | dot*
 */
import { Tag } from '@/components';

const statuses = [
  ['Approved', 'success'],
  ['In review', 'processing'],
  ['Pending', 'warning'],
  ['Rejected', 'error'],
  ['Draft', 'default'],
];
const categories = [
  ['Office', 'blue'],
  ['Safety', 'orange'],
  ['IT', 'purple'],
  ['Custom', '#0f766e'],
];

export default function Demo({ variant = 'dot' }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        {statuses.map(([label, color]) => (
          <Tag key={label} variant={variant} color={color}>
            {label}
          </Tag>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        {categories.map(([label, color]) => (
          <Tag key={label} variant={variant} color={color}>
            {label}
          </Tag>
        ))}
      </div>
    </div>
  );
}
