/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: image menerima nama bawaan 'simple' (gambar kecil untuk tempat sempit) atau 'default', selain elemen atau URL. classNames / styles mengatur bagian image, description, dan footer.
 * description.en: image takes a preset name 'simple' (a small picture for tight places) or 'default', besides an element or a URL. classNames / styles style the image, description and footer parts.
 */
import { Button, Card, Empty, InboxIcon } from '@/components';

export default function Demo() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card title="Simple">
        <Empty image="simple" description="No open requests" classNames={{ description: 'text-xs' }} />
      </Card>
      <Card title="Custom">
        <Empty
          image={<InboxIcon className="size-10 text-primary" />}
          description="No purchase orders yet"
          className="my-4"
          classNames={{ description: 'text-base text-ink dark:text-ink-dark', footer: 'mt-3' }}
          styles={{ image: { marginBottom: 8 } }}
        >
          <Button type="primary">Create PO</Button>
        </Empty>
      </Card>
    </div>
  );
}
