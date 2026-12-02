/**
 * title: Vertikal dan horizontal
 * title.en: Vertical and horizontal
 * description: orientation="horizontal" menjajarkan titik di satu garis mendatar: isi di bawah garis, label (mis. tanggal) di atasnya. mode="alternate" membuat isi bergantian atas-bawah, mode="right" menaruh isi di atas. Bila ruangnya sempit, timeline horizontal bisa di-scroll ke samping. pending dan reverse tetap berlaku.
 * description.en: orientation="horizontal" lines the dots up on one horizontal line: content below it, labels (e.g. dates) above. mode="alternate" alternates the content above and below, mode="right" puts it above. When space is tight, a horizontal timeline scrolls sideways. pending and reverse still apply.
 * control: orientation = vertical | horizontal*
 * control: mode = left | alternate | right
 * control: pending = boolean on
 */
import { Timeline } from '@/components';

const items = [
  { label: '10 Nov', children: 'Request created' },
  { label: '11 Nov', children: 'Approved by department head', color: 'green' },
  { label: '12 Nov', children: 'Approved by purchasing', color: 'green' },
  { label: '13 Nov', children: 'PO sent to PT Sinar Jaya' },
  { label: '18 Nov', children: 'Partial delivery (60%)', color: 'orange' },
];

export default function Demo({ orientation = 'horizontal', mode = 'left', pending = true }) {
  return <Timeline orientation={orientation} mode={mode} pending={pending && 'Waiting for the rest...'} items={items} />;
}
