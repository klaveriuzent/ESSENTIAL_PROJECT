/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bungkus tiap elemen (item) dan pemisahnya (split). className="flex" mengganti inline-flex bawaan, jadi Space bisa selebar induknya.
 * description.en: classNames and styles style the wrapper of each element (item) and the separator (split). className="flex" replaces the built-in inline-flex, so Space can take its parent's full width.
 */
import { Button, Space } from '@/components';

export default function Demo() {
  return (
    <Space
      className="flex rounded-md border border-line p-2 dark:border-line-dark"
      split="|"
      classNames={{ item: 'flex-1', split: 'text-ink/65 dark:text-ink-dark/65' }}
    >
      <Button block>Office chairs</Button>
      <Button block>Printer toner</Button>
      <Button block>Safety helmets</Button>
    </Space>
  );
}
