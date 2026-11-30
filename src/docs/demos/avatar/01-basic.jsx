/**
 * title: Dasar
 * title.en: Basic
 * description: Avatar menampilkan gambar (src), ikon (icon), atau teks (children), dengan size large, default, small, atau angka piksel. shape="square" untuk sudut kotak. initialsOf membuat inisial dari nama.
 * description.en: Avatar shows an image (src), an icon (icon), or text (children), with size large, default, small, or a pixel number. shape="square" for square corners. initialsOf builds initials from a name.
 */
import { User } from 'lucide-react';
import { Avatar, initialsOf } from '@/components';

const photo =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#0d6efd"/><circle cx="32" cy="25" r="12" fill="#fff"/><ellipse cx="32" cy="58" rx="22" ry="16" fill="#fff"/></svg>'
  );

export default function Demo() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Avatar size={64} icon={<User />} />
        <Avatar size="large" icon={<User />} />
        <Avatar icon={<User />} />
        <Avatar size="small" icon={<User />} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Avatar size="large" src={photo} />
        <Avatar size="large">{initialsOf('Admin Demo')}</Avatar>
        <Avatar size="large" shape="square">
          PO
        </Avatar>
        <Avatar size="large" shape="square" style={{ backgroundColor: 'var(--color-success)' }}>
          OK
        </Avatar>
      </div>
    </div>
  );
}
