/**
 * title: Jenis tombol
 * title.en: Button types
 * description: type mengatur jenis tombol: primary untuk aksi utama (cukup satu per area), default untuk aksi biasa, dashed untuk aksi tambah, text dan link untuk aksi ringan.
 * description.en: type sets the button kind: primary for the main action (one per area), default for regular actions, dashed for "add" actions, text and link for light actions.
 */
import { Button } from '@/components';

export default function Demo() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="primary">Primary</Button>
      <Button>Default</Button>
      <Button type="dashed">Dashed</Button>
      <Button type="text">Text</Button>
      <Button type="link">Link</Button>
    </div>
  );
}
