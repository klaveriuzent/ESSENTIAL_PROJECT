/**
 * title: Aksi di bawah
 * title.en: Bottom actions
 * description: actions berisi array elemen yang tampil sebagai baris aksi di bagian bawah, dibagi rata.
 * description.en: actions takes an array of elements shown as an action bar at the bottom, split evenly.
 */
import { Eye, Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { Button, Card } from '@/components';

export default function Demo() {
  return (
    <Card
      className="max-w-md"
      title="Latest Vendors"
      extra={<Button type="text" size="small" icon={<RefreshCw />} aria-label="Refresh" />}
      actions={[
        <Button key="view" type="text" size="small" icon={<Eye />}>View</Button>,
        <Button key="edit" type="text" size="small" icon={<Pencil />}>Edit</Button>,
        <Button key="delete" type="text" size="small" danger icon={<Trash2 />}>Delete</Button>,
      ]}
    >
      <ul className="list-inside list-disc">
        <li>PT Sinar Jaya</li>
        <li>CV Maju Bersama</li>
        <li>PT Teknik Utama</li>
      </ul>
    </Card>
  );
}
