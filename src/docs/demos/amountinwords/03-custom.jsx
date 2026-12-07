/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur label dan teks terbilang (root, label, text). Class Anda menang atas class bawaan untuk properti yang sama, misalnya not-italic membuat teks tegak.
 * description.en: classNames and styles style the label and the words (root, label, text). Your classes win over the built-in ones for the same property, e.g. not-italic sets the words upright.
 */
import { AmountInWords } from '@/components';

export default function Demo() {
  return (
    <div className="grid gap-3">
      <AmountInWords value={18600000} lang="id" suffix="saja" classNames={{ label: 'font-semibold text-ink dark:text-ink-dark', text: 'not-italic' }} />
      <AmountInWords
        value={2450000}
        lang="id"
        label="Terbilang"
        className="rounded-md border border-dashed border-line px-3 py-2 dark:border-line-dark"
        styles={{ text: { textTransform: 'uppercase', letterSpacing: '0.03em' } }}
      />
    </div>
  );
}
