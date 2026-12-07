/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian slider: root, rail (jalur abu), track (bagian terisi), dot (titik marks di jalur), handle (kenop), tooltip (gelembung nilai), mark (label di bawah jalur). Panah gelembung ikut warna gelembungnya.
 * description.en: classNames and styles style the slider parts: root, rail (the grey line), track (the filled part), dot (a mark's dot on the rail), handle (the knob), tooltip (the value bubble), mark (a label under the rail). The bubble's arrow follows its color.
 */
import { Slider } from '@/components';

export default function Demo() {
  return (
    <div className="flex max-w-md flex-col gap-8 pt-6">
      <Slider
        aria-label="Discount"
        defaultValue={30}
        tooltip={{ formatter: (v) => `${v}%` }}
        classNames={{ track: 'bg-success group-hover:bg-success', handle: 'border-success', tooltip: 'bg-success' }}
        styles={{ rail: { height: 6, top: -1 }, track: { height: 6, top: -1 } }}
      />
      <Slider
        aria-label="Budget"
        range
        defaultValue={[20, 60]}
        marks={{ 0: 'Rp 0', 50: 'Rp 50 jt', 100: 'Rp 100 jt' }}
        classNames={{ mark: 'font-medium', dot: 'size-2.5' }}
      />
    </div>
  );
}
