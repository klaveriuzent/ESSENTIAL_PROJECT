/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames / styles mengatur bagian badge: root, indicator (tempat badge di pojok), count, dot. Class Anda menang atas class bawaan untuk properti yang sama, misalnya px-2 menggantikan padding bawaan.
 * description.en: classNames / styles style the badge parts: root, indicator (the corner holder), count, dot. Your classes win over the built-in ones for the same property, e.g. px-2 replaces the built-in padding.
 */
import { Badge, Button } from '@/components';

export default function Demo() {
  return (
    <div className="flex flex-wrap items-center gap-8">
      <Badge count={8} classNames={{ count: 'px-2 text-xs', indicator: 'top-1 right-1' }}>
        <Button>Inbox</Button>
      </Badge>
      <Badge count={250} overflowCount={99} color="#0f766e" styles={{ count: { fontWeight: 700 } }}>
        <Button>Approvals</Button>
      </Badge>
      <Badge dot color="warning" classNames={{ dot: 'size-3 animate-pulse' }}>
        <Button>Messages</Button>
      </Badge>
      <Badge count="New" color="primary" classNames={{ count: 'rounded-md uppercase' }} />
    </div>
  );
}
