/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian matriks (rule, header, band, range, steps, step, issues, add-band, ...) tanpa menyalin komponennya. Di sini kartu langkah dibuat bulat dan rentang nilai ditebalkan.
 * description.en: classNames and styles style the matrix parts (rule, header, band, range, steps, step, issues, add-band, ...) without copying the component. Here the step cards are rounded and the amount bands are bold.
 */
import { ApprovalMatrix } from '@/components';
import { LOCALE } from './_data.js';

const value = {
  rules: [
    {
      key: 'r1',
      match: {},
      bands: [
        { key: 'b1', from: 0, to: 5000000, steps: [{ key: 's1', title: 'Supervisor', approvers: [], mode: 'all' }] },
        {
          key: 'b2',
          from: 5000000,
          to: null,
          steps: [
            { key: 's2', title: 'Supervisor', approvers: [], mode: 'all' },
            { key: 's3', title: 'Manajer', approvers: [{ name: 'Sari' }, { name: 'Hendra' }], mode: 'any' },
          ],
        },
      ],
    },
  ],
};

export default function Demo() {
  return (
    <ApprovalMatrix
      value={value}
      readOnly
      highlight={{ amount: 7500000 }}
      locale={LOCALE}
      classNames={{
        rule: 'rounded-xl',
        header: 'bg-primary/5',
        range: 'font-semibold',
        step: 'rounded-full border-primary/30 bg-primary/5 px-3',
      }}
      styles={{ band: { paddingBlock: 16 } }}
    />
  );
}
