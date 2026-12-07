/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: color memberi latar warna tema atau warna CSS apa saja. classNames / styles mengatur bagian avatar (root, image, text) dan Avatar.Group (root, item, more). max.render mengganti isi avatar "+N", mis. menjadi "5 lagi".
 * description.en: color gives a theme color or any CSS color as the background. classNames / styles style the avatar parts (root, image, text) and Avatar.Group (root, item, more). max.render replaces the content of the "+N" avatar, e.g. "5 more".
 */
import { Avatar } from '@/components';

export default function Demo() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      <Avatar color="success">BS</Avatar>
      <Avatar color="#7c3aed" shape="square" classNames={{ text: 'tracking-wider' }}>
        RP
      </Avatar>
      <Avatar size="large" className="rounded-xl" styles={{ root: { boxShadow: '0 0 0 2px var(--color-warning)' } }}>
        AD
      </Avatar>
      <Avatar.Group max={{ count: 3, render: (n) => <span className="text-[10px]">+{n} lagi</span> }} classNames={{ more: 'bg-primary', item: 'ring-4' }}>
        <Avatar color="info">AL</Avatar>
        <Avatar color="warning">BM</Avatar>
        <Avatar color="danger">CJ</Avatar>
        <Avatar>DK</Avatar>
        <Avatar>EP</Avatar>
      </Avatar.Group>
    </div>
  );
}
