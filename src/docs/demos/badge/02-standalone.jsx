/**
 * title: Berdiri sendiri dan warna
 * title.en: Standalone and colors
 * description: Tanpa children, Badge tampil sebagai label kecil, misalnya di samping teks atau di menu sidebar (lewat extra). color mengikuti warna tema; count boleh berupa teks.
 * description.en: Without children, Badge shows as a small label, e.g. next to text or in a sidebar menu (through extra). color uses the theme colors; count can be text.
 */
import { Badge } from '@/components';

export default function Demo() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {['primary', 'secondary', 'success', 'danger', 'warning', 'info'].map((color) => (
        <Badge key={color} count={color} color={color} />
      ))}
      <span className="flex items-center gap-2">
        Purchase Order <Badge count={3} />
      </span>
      <Badge count="New" color="success" />
    </div>
  );
}
