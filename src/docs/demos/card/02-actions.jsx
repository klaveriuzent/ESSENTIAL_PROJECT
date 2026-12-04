/**
 * title: Aksi di bawah
 * title.en: Bottom actions
 * description: actions berisi array elemen yang tampil sebagai baris aksi di bagian bawah, dibagi rata.
 * description.en: actions takes an array of elements shown as an action bar at the bottom, split evenly.
 */
import { Button, Card, EyeIcon, PencilIcon, RefreshCwIcon, Trash2Icon } from '@/components';

export default function Demo() {
  return (
    <Card
      className="max-w-md"
      title="Latest Vendors"
      extra={<Button type="text" size="small" icon={<RefreshCwIcon />} aria-label="Refresh" />}
      actions={[
        <Button key="view" type="text" size="small" icon={<EyeIcon />}>View</Button>,
        <Button key="edit" type="text" size="small" icon={<PencilIcon />}>Edit</Button>,
        <Button key="delete" type="text" size="small" danger icon={<Trash2Icon />}>Delete</Button>,
      ]}
    >
      <ul className="list-inside list-disc">
        <li>PT Alfa Jaya</li>
        <li>CV Echo Bersama</li>
        <li>PT Bravo Teknik</li>
      </ul>
    </Card>
  );
}
