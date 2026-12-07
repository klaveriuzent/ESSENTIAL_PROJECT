/**
 * title: Warna bebas dan atur per bagian
 * title.en: Any color and per-part styling
 * description: color menerima warna CSS apa saja, misalnya '#7c3aed', dan bisa dipakai di semua variant; teks pada latar penuh otomatis gelap atau terang, dan di mode gelap warnanya dibuat lebih terang supaya tetap terbaca. classNames dan styles mengatur bagian di dalam tombol (root, icon, label, spinner). Class Anda menang atas class bawaan untuk properti yang sama, misalnya rounded-none menggantikan sudut bawaan. Setiap bagian bertanda data-slot (button, button-icon, button-label, button-spinner).
 * description.en: color takes any CSS color, e.g. '#7c3aed', and works with every variant; text on a full color background turns dark or light by itself, and in dark mode the color is lightened so it stays readable. classNames and styles style the parts inside the button (root, icon, label, spinner). Your classes win over the built-in ones for the same property, e.g. rounded-none replaces the built-in corners. Every part carries data-slot (button, button-icon, button-label, button-spinner).
 */
import { Button, CheckIcon, PlusIcon, SaveIcon } from '@/components';

const VARIANTS = ['solid', 'outlined', 'dashed', 'filled', 'text', 'link'];

export default function Demo() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        {VARIANTS.map((v) => (
          <Button key={v} variant={v} color="#7c3aed" icon={<PlusIcon />}>
            {v}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <Button variant="solid" color="#fde047">
          Light color
        </Button>
        <Button variant="filled" color="darkgreen">
          Named color
        </Button>
        <Button
          type="primary"
          icon={<CheckIcon />}
          className="rounded-none px-6"
          classNames={{ icon: 'text-green-200', label: 'font-semibold tracking-wide uppercase' }}
        >
          Approve PO
        </Button>
        <Button loading styles={{ spinner: { color: '#f59e0b' } }} icon={<SaveIcon />}>
          Saving
        </Button>
      </div>
    </div>
  );
}
