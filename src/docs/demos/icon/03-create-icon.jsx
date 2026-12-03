/**
 * title: Membuat ikon sendiri
 * title.en: Making your own icon
 * description: createIcon membuat ikon baru dari bentuk SVG di grid 24x24 (pasangan [tag, atribut]); hasilnya punya props yang sama dengan ikon bawaan. Bentuknya bisa disalin dari file SVG ikon garis mana pun yang memakai viewBox 0 0 24 24. Aplikasi juga tetap boleh memakai paket ikon lain untuk prop icon.
 * description.en: createIcon builds a new icon from SVG shapes on a 24x24 grid ([tag, attributes] pairs); the result takes the same props as the built-in icons. The shapes can be copied from any line icon SVG that uses viewBox 0 0 24 24. Apps may still use another icon package for icon props.
 */
import { Button, Space, createIcon } from '@/components';

const TruckIcon = createIcon('Truck', [
  ['path', { d: 'M3 6h11v10H3z' }],
  ['path', { d: 'M14 9h4l3 3v4h-7' }],
  ['circle', { cx: 7, cy: 17, r: 2 }],
  ['circle', { cx: 17, cy: 17, r: 2 }],
]);

const InvoiceIcon = createIcon('Invoice', [
  ['path', { d: 'M6 3h12v18l-3-2-3 2-3-2-3 2z' }],
  ['path', { d: 'M9 8h6' }],
  ['path', { d: 'M9 12h6' }],
  ['path', { d: 'M9 16h3' }],
]);

export default function Demo() {
  return (
    <Space size="large" align="center">
      <TruckIcon className="text-primary dark:text-primary-light" />
      <InvoiceIcon size={32} strokeWidth={1.5} />
      <Button icon={<TruckIcon />}>Track delivery</Button>
    </Space>
  );
}
