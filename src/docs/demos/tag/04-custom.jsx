/**
 * title: Bentuk dan atur per bagian
 * title.en: Shape and per-part styling
 * description: shape="round" membuat ujung tag membulat penuh seperti kapsul. classNames dan styles mengatur bagian di dalam tag (root, dot, icon, label, close) tanpa menyalin komponennya; class Anda menang atas class bawaan untuk properti yang sama. Setiap bagian bertanda data-slot (tag, tag-icon, tag-label, tag-close, ...) sehingga bisa diatur dari CSS sendiri.
 * description.en: shape="round" gives the tag fully rounded, pill-shaped ends. classNames and styles style the parts inside the tag (root, dot, icon, label, close) without copying the component; your classes win over the built-in ones for the same property. Every part carries data-slot (tag, tag-icon, tag-label, tag-close, ...) so your own CSS can reach it.
 */
import { useState } from 'react';
import { PackageIcon, StarIcon, Tag, TagIcon, TruckIcon } from '@/components';

const CATEGORIES = ['Office chairs', 'Printer toner', 'Safety helmets'];

export default function Demo() {
  const [picked, setPicked] = useState(['Office chairs']);
  const toggle = (c, on) => setPicked((p) => (on ? [...p, c] : p.filter((x) => x !== c)));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Tag shape="round" color="success" icon={<TruckIcon />}>
          Shipped
        </Tag>
        <Tag shape="round" color="#7c3aed" variant="solid" icon={<StarIcon />}>
          Priority vendor
        </Tag>
        <Tag shape="round" variant="dot" color="warning">
          Waiting for approval
        </Tag>
      </div>
      <div className="flex flex-wrap gap-2">
        <Tag
          color="processing"
          icon={<PackageIcon />}
          closable
          className="h-7 px-2.5 text-sm"
          classNames={{ icon: 'text-primary', label: 'font-medium', close: 'opacity-100 hover:text-danger' }}
        >
          PT Alfa Jaya
        </Tag>
        <Tag closable icon={<TagIcon />} styles={{ label: { letterSpacing: '0.04em' }, close: { marginInlineStart: 4 } }}>
          CV Beta
        </Tag>
      </div>
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <Tag.CheckableTag key={c} shape="round" checked={picked.includes(c)} onChange={(on) => toggle(c, on)} className="px-3">
            {c}
          </Tag.CheckableTag>
        ))}
      </div>
    </div>
  );
}
