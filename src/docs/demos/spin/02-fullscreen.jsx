/**
 * title: Layar penuh dan indikator kustom
 * title.en: Fullscreen and custom indicator
 * description: fullscreen menutupi seluruh halaman, misalnya saat menyimpan data yang tidak boleh diganggu. indicator mengganti cincin berputar dengan ikon apa saja.
 * description.en: fullscreen covers the whole page, for example while saving data that must not be interrupted. indicator replaces the turning ring with any icon.
 */
import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button, Spin } from '@/components';

export default function Demo() {
  const [saving, setSaving] = useState(false);

  const save = () => {
    setSaving(true);
    setTimeout(() => setSaving(false), 2000);
  };

  return (
    <div className="flex items-center gap-6">
      <Button type="primary" onClick={save}>Save PO (2 s)</Button>
      <Spin indicator={<Loader2 className="animate-spin" />} />
      <Spin size="large" indicator={<Loader2 className="animate-spin" />} />
      <Spin fullscreen spinning={saving} tip="Saving purchase order..." />
    </div>
  );
}
