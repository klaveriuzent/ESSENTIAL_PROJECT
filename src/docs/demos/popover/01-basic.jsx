/**
 * title: Dasar
 * title.en: Basic
 * description: Seperti Tooltip, tetapi berupa kartu dengan title dan content yang boleh berisi apa saja. trigger="click" membuka dengan klik dan tetap terbuka sampai klik di luar atau Esc.
 * description.en: Like a Tooltip, but a card with a title and content that can hold anything. trigger="click" opens on click and stays open until you click outside or press Esc.
 */
import { Button, Popover } from '@/components';

const content = (
  <div className="space-y-1">
    <p>Contact: Budi · 0812-0000-0000</p>
    <p>Payment term: 30 days</p>
    <a href="#" className="text-primary dark:text-primary-light">
      Open vendor page
    </a>
  </div>
);

export default function Demo() {
  return (
    <div className="flex flex-wrap gap-2">
      <Popover title="PT Sinar Jaya" content={content}>
        <Button>Hover</Button>
      </Popover>
      <Popover title="PT Sinar Jaya" content={content} trigger="click" placement="bottomLeft">
        <Button type="primary">Click</Button>
      </Popover>
    </div>
  );
}
