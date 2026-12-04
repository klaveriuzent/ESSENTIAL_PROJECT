/**
 * title: Galeri dengan thumbnail
 * title.en: Gallery with thumbnails
 * description: ref memberi goTo(index), next(), dan prev() untuk kendali dari luar carousel, di sini lewat baris thumbnail; afterChange memberi tahu slide yang tampil sehingga detail di sampingnya ikut berganti. dots={false} karena thumbnail sudah menggantikan titik.
 * description.en: ref gives goTo(index), next(), and prev() to control it from outside, here from a row of thumbnails; afterChange reports the slide shown so the details beside it follow. dots={false} because the thumbnails take the dots' place.
 */
import { useRef, useState } from 'react';
import { Button, Carousel, PlusIcon, Tag } from '@/components';
import { ITEMS, rupiah } from './_items.jsx';

export default function Demo() {
  const carousel = useRef(null);
  const [current, setCurrent] = useState(0);
  const item = ITEMS[current];

  return (
    <div className="mx-auto grid max-w-3xl gap-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="grid gap-2">
        <Carousel ref={carousel} arrows dots={false} draggable beforeChange={(_, to) => setCurrent(to)} className="rounded-xl" aria-label="Foto barang">
          {ITEMS.map(({ name, icon: Icon, photo }) => (
            <div key={name} className={`flex h-60 items-center justify-center bg-linear-to-br ${photo}`}>
              <Icon size={112} strokeWidth={1} aria-label={name} />
            </div>
          ))}
        </Carousel>
        <div className="grid grid-cols-4 gap-2">
          {ITEMS.map(({ name, icon: Icon, photo }, i) => (
            <button
              key={name}
              type="button"
              onClick={() => carousel.current.goTo(i)}
              aria-label={name}
              aria-current={i === current || undefined}
              className={`flex h-16 cursor-pointer items-center justify-center rounded-lg bg-linear-to-br ring-offset-2 ring-offset-surface transition dark:ring-offset-surface-dark ${photo} ${
                i === current ? 'ring-2 ring-primary' : 'opacity-55 hover:opacity-100'
              }`}
            >
              <Icon size={28} strokeWidth={1.5} />
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div>
          <p className="text-xs text-ink/65 dark:text-ink-dark/65">{item.code}</p>
          <h3 className="text-lg font-semibold">{item.name}</h3>
        </div>
        <p className="text-2xl font-semibold text-primary dark:text-primary-light">{rupiah(item.price)}</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
          <dt className="text-ink/65 dark:text-ink-dark/65">Vendor</dt>
          <dd>{item.vendor}</dd>
          <dt className="text-ink/65 dark:text-ink-dark/65">Stok</dt>
          <dd className="flex items-center gap-2">
            {item.stock} unit
            {item.stock < 5 ? <Tag color="warning">Stok menipis</Tag> : <Tag color="success">Tersedia</Tag>}
          </dd>
        </dl>
        <div className="mt-auto flex items-center gap-2 pt-2">
          <Button type="primary" icon={<PlusIcon />}>
            Tambah ke PR
          </Button>
          <span className="ml-auto text-sm text-ink/65 dark:text-ink-dark/65">
            {current + 1} / {ITEMS.length}
          </span>
        </div>
      </div>
    </div>
  );
}
