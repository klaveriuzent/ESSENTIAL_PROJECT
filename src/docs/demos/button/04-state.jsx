/**
 * title: Nonaktif, loading, dan lebar penuh
 * title.en: Disabled, loading, and full width
 * description: disabled membuat tombol tidak bisa diklik, loading menampilkan putaran dan menahan klik (cocok saat menyimpan), block membuat tombol selebar wadahnya. htmlType="submit" untuk tombol kirim form.
 * description.en: disabled makes the button unclickable, loading shows a spinner and blocks clicks (useful while saving), block makes the button as wide as its container. htmlType="submit" for form submit buttons.
 */
import { useState } from 'react';
import { Save } from 'lucide-react';
import { Button } from '@/components';

export default function Demo() {
  const [saving, setSaving] = useState(false);

  const save = () => {
    setSaving(true);
    setTimeout(() => setSaving(false), 1500);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="primary" disabled>Disabled</Button>
        <Button disabled>Disabled</Button>
        <Button type="primary" icon={<Save />} loading={saving} onClick={save}>
          {saving ? 'Saving...' : 'Click to save'}
        </Button>
      </div>
      <Button type="primary" block>
        Block button
      </Button>
    </div>
  );
}
