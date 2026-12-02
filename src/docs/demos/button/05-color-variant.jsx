/**
 * title: Warna dan variant
 * title.en: Color and variant
 * description: color + variant menggantikan type + danger dengan kombinasi yang lebih lengkap. variant="filled" memberi latar pudar tanpa garis (tampilan "soft"), cocok untuk aksi sekunder yang tetap berwarna. color tersedia default, primary, danger, success, dan warning. type dan danger tetap bisa dipakai.
 * description.en: color + variant replace type + danger with a fuller set of combinations. variant="filled" gives a soft tinted background without a border (the "soft" look), good for secondary actions that still carry color. color can be default, primary, danger, success, or warning. type and danger still work.
 * control: variant = solid | outlined | dashed | filled* | text | link
 */
import { Check, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components';

export default function Demo({ variant = 'filled' }) {
  return (
    <div className="flex flex-wrap gap-3">
      <Button variant={variant} color="default">
        Default
      </Button>
      <Button variant={variant} color="primary" icon={<Plus />}>
        New request
      </Button>
      <Button variant={variant} color="success" icon={<Check />}>
        Approve
      </Button>
      <Button variant={variant} color="warning">
        Ask revision
      </Button>
      <Button variant={variant} color="danger" icon={<Trash2 />}>
        Delete
      </Button>
    </div>
  );
}
