/**
 * title: Dasar
 * title.en: Basic
 * description: Bungkus elemen dengan Badge untuk memberi angka di pojok kanan atas. count di atas overflowCount tampil sebagai "99+"; count 0 disembunyikan kecuali showZero. dot menampilkan titik saja.
 * description.en: Wrap an element in Badge to put a number on its top-right corner. A count above overflowCount shows as "99+"; a count of 0 is hidden unless showZero. dot shows only a dot.
 */
import { Bell, Mail } from 'lucide-react';
import { Avatar, Badge } from '@/components';

export default function Demo() {
  return (
    <div className="flex flex-wrap items-center gap-8">
      <Badge count={5}>
        <Avatar shape="square" size="large" icon={<Mail />} />
      </Badge>
      <Badge count={120}>
        <Avatar shape="square" size="large" icon={<Bell />} />
      </Badge>
      <Badge count={0} showZero>
        <Avatar shape="square" size="large">AD</Avatar>
      </Badge>
      <Badge dot>
        <Bell className="size-5" />
      </Badge>
    </div>
  );
}
