/**
 * title: Marks
 * title.en: Marks
 * description: marks memberi label di bawah jalur, dan kenop juga menempel ke titik-titik itu. Dengan step={null} hanya titik marks yang bisa dipilih, cocok untuk pilihan bertingkat. Label bisa berupa { label, style }. included={false} hanya menampilkan kenop tanpa isian jalur. tooltip.open selalu menampilkan gelembungnya.
 * description.en: marks puts labels under the rail, and the handle also snaps to those points. With step={null} only the marks can be picked, good for graded choices. A label can be { label, style }. included={false} shows the handle without filling the rail. tooltip.open always shows the bubble.
 */
import { Slider } from '@/components';

const discount = { 0: '0%', 10: '10%', 25: '25%', 50: { label: <strong>50%</strong>, style: { color: 'var(--color-danger)' } } };
const priority = { 1: 'Rendah', 2: 'Normal', 3: 'Tinggi', 4: 'Mendesak' };

export default function Demo() {
  return (
    <div className="grid max-w-md gap-8">
      <div className="grid gap-1">
        <span className="text-sm font-medium">Diskon (kelipatan 5, menempel ke marks)</span>
        <Slider min={0} max={50} step={5} marks={discount} defaultValue={10} tooltip={{ formatter: (v) => `${v}%` }} aria-label="Diskon" />
      </div>
      <div className="grid gap-1">
        <span className="text-sm font-medium">Prioritas (hanya marks)</span>
        <Slider min={1} max={4} step={null} marks={priority} defaultValue={2} included={false} tooltip={false} aria-label="Prioritas" />
      </div>
      <div className="grid gap-1 pt-6">
        <span className="text-sm font-medium">Toleransi qty</span>
        <Slider range min={-20} max={20} marks={{ '-20': '-20%', 0: '0', 20: '+20%' }} defaultValue={[-5, 10]} tooltip={{ open: true, formatter: (v) => `${v > 0 ? '+' : ''}${v}%` }} aria-label="Toleransi qty" />
      </div>
    </div>
  );
}
