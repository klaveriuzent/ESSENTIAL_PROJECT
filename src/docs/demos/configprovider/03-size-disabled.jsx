/**
 * title: Ukuran, tampilan & nonaktif
 * title.en: Size, look & disabled
 * description: componentSize, variant, dan componentDisabled menjadi bawaan semua field di dalamnya: Input, Select, InputNumber, DatePicker, CurrencyInput, dan lainnya. Prop milik Form atau field itu sendiri tetap menang, jadi satu field bisa tetap berbeda.
 * description.en: componentSize, variant, and componentDisabled become the default of every field inside: Input, Select, InputNumber, DatePicker, CurrencyInput, and the rest. A Form's or the field's own prop still wins, so one field can still differ.
 * control: size = small | middle* | large
 * control: variant = outlined | filled | underlined
 * control: disabled = boolean
 */
import { ConfigProvider, CurrencyInput, DatePicker, Input, InputNumber, Select } from '@/components';

export default function Demo({ size = 'middle', variant = 'outlined', disabled = false }) {
  return (
    <ConfigProvider componentSize={size} variant={variant} componentDisabled={disabled}>
      <div className="mx-auto grid max-w-xl gap-3 sm:grid-cols-2">
        <Input placeholder="Nama barang" />
        <Select placeholder="Satuan" aria-label="Satuan" options={['unit', 'pcs', 'box'].map((v) => ({ value: v, label: v }))} />
        <InputNumber placeholder="Qty" min={1} />
        <CurrencyInput placeholder="Harga satuan" />
        <DatePicker />
        <Input placeholder="Selalu aktif (prop sendiri menang)" disabled={false} size="middle" variant="outlined" />
      </div>
    </ConfigProvider>
  );
}
