/**
 * title: Prefix, addon, ukuran
 * title.en: Prefix, addons, sizes
 * description: prefix di dalam kotak, addonBefore/addonAfter di luar. controls={false} menyembunyikan tombol − / +.
 * description.en: prefix inside the box, addonBefore/addonAfter outside. controls={false} hides the − / + buttons.
 */
import { InputNumber } from '@/components';

export default function Demo() {
  return (
    <div className="grid max-w-xs gap-3">
      <InputNumber prefix="Rp" defaultValue={250000} min={0} step={1000} />
      <InputNumber addonAfter="%" defaultValue={11} min={0} max={100} />
      <InputNumber addonBefore="Qty" addonAfter="pcs" defaultValue={12} />
      <InputNumber size="large" controls={false} placeholder="Large, no controls" />
      <InputNumber size="small" placeholder="Small" />
    </div>
  );
}
