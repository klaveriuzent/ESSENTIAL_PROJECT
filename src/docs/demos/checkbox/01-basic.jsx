/**
 * title: Dasar dan grup
 * title.en: Basic and group
 * description: Checkbox tunggal memakai checked/onChange (e.target.checked). Checkbox.Group menerima options dan mengembalikan array nilai yang dicentang. indeterminate cocok untuk kotak "pilih semua".
 * description.en: A single Checkbox uses checked/onChange (e.target.checked). Checkbox.Group takes options and returns the array of checked values. indeterminate suits a "select all" box.
 */
import { useState } from 'react';
import { Checkbox } from '@/components';

const options = ['Office', 'Warehouse', 'Plant', 'Workshop'];

export default function Demo() {
  const [checked, setChecked] = useState(['Office']);
  const all = checked.length === options.length;

  return (
    <div className="space-y-4">
      <Checkbox defaultChecked>Remember me</Checkbox>
      <div>
        <Checkbox
          indeterminate={checked.length > 0 && !all}
          checked={all}
          onChange={(e) => setChecked(e.target.checked ? options : [])}
        >
          All locations
        </Checkbox>
        <div className="mt-2 border-t border-line pt-2">
          <Checkbox.Group options={options} value={checked} onChange={setChecked} />
        </div>
      </div>
      <Checkbox.Group options={[{ label: 'Enabled', value: 'a' }, { label: 'Disabled', value: 'b', disabled: true }]} defaultValue={['b']} />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">value: {JSON.stringify(checked)}</p>
    </div>
  );
}
