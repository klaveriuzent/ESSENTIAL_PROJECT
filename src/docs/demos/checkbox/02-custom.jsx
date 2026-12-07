/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian checkbox: root (label luar), control (kotaknya), indicator (tanda centang), label (teks). Di Checkbox.Group, classNames.item berlaku untuk setiap checkbox di dalamnya. Contoh kedua membuat pilihan berbentuk kartu yang seluruh areanya bisa diklik.
 * description.en: classNames and styles style the checkbox parts: root (the outer label), control (the box), indicator (the check mark), label (the text). In Checkbox.Group, classNames.item applies to every checkbox inside it. The second example turns the options into cards whose whole area is clickable.
 */
import { Checkbox } from '@/components';

const options = [
  { label: 'Office chairs', value: 'chairs' },
  { label: 'Printer toner', value: 'toner' },
  { label: 'Safety helmets', value: 'helmets' },
];

export default function Demo() {
  return (
    <div className="flex flex-col gap-5">
      <Checkbox defaultChecked classNames={{ control: 'rounded-full', label: 'font-medium' }} styles={{ label: { letterSpacing: '0.02em' } }}>
        Round box, bold label
      </Checkbox>
      <Checkbox.Group
        options={options}
        defaultValue={['toner']}
        className="gap-3"
        classNames={{
          item: 'rounded-lg border border-line px-4 py-3 hover:border-primary has-checked:border-primary has-checked:bg-primary/5 dark:border-line-dark',
        }}
      />
    </div>
  );
}
