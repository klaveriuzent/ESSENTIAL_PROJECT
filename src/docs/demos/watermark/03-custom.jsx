/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames / styles mengatur bagian Watermark: root (wadah) dan layer (lapisan tanda yang berulang), mis. membuat tanda lebih samar dengan opacity.
 * description.en: classNames / styles style the Watermark parts: root (the container) and layer (the repeated marks), e.g. making the marks fainter with opacity.
 */
import { Watermark } from '@/components';

export default function Demo() {
  return (
    <Watermark content={['PT Alfa Jaya', 'INTERNAL']} className="rounded-lg border border-line p-6 dark:border-line-dark" styles={{ layer: { opacity: 0.6 } }}>
      <h4 className="mb-2 font-semibold">Purchase Order PO-2026-0451</h4>
      <p className="text-sm text-ink/70 dark:text-ink-dark/70">40 safety helmets and 12 printer toner cartridges for the Bekasi warehouse. Delivery within 14 days after approval.</p>
    </Watermark>
  );
}
