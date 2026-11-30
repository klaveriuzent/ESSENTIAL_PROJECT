/**
 * title: Bahaya
 * title.en: Danger
 * description: danger membuat versi merah dari setiap type, untuk aksi seperti hapus atau tolak.
 * description.en: danger makes a red version of any type, for actions such as delete or reject.
 */
import { Button } from '@/components';

export default function Demo() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="primary" danger>Delete</Button>
      <Button danger>Reject</Button>
      <Button type="dashed" danger>Remove row</Button>
      <Button type="text" danger>Cancel</Button>
      <Button type="link" danger>Remove</Button>
    </div>
  );
}
