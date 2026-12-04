/**
 * title: Ikon dari set lain
 * title.en: Icons from another set
 * description: Aplikasi bebas memakai library ikon apa pun. Setiap prop ikon (icon, prefix, suffix, ...) menerima React node apa saja, jadi ikon dari paket lain cukup dipasang seperti ikon bawaan, mis. icon={<Bell />}. Di sini sebuah SVG inline menjadi contohnya; ukurannya diatur oleh komponen, seperti ikon bawaan.
 * description.en: Apps are free to use any icon library. Every icon prop (icon, prefix, suffix, ...) takes any React node, so an icon from another package goes in just like a built-in one, e.g. icon={<Bell />}. Here an inline SVG stands in for it; the component sizes it like a built-in icon.
 */
import { Button, Input, Space, Statistic } from '@/components';

// Any icon component works the same way: a filled icon drawn on its own 20x20 grid
function LeafIcon(props) {
  return (
    <svg viewBox="0 0 20 20" width="1em" height="1em" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M17 3c-7 0-12 3.5-12 9.5 0 1.3.4 2.5 1 3.5L3.3 18.7l1 1L7 17c1 .6 2.2 1 3.5 1C16.5 18 17 10 17 3Zm-6.8 9.9-1.4-1.4C11 9.3 13 8 15 7.5c-.6 2-2 3.6-4.8 5.4Z" />
    </svg>
  );
}

export default function Demo() {
  return (
    <Space direction="vertical" size="large">
      <Space wrap>
        <Button type="primary" icon={<LeafIcon />}>
          Plant block
        </Button>
        <Button icon={<LeafIcon />} aria-label="Plant block" />
      </Space>
      <Input prefix={<LeafIcon />} placeholder="Search blocks" aria-label="Search blocks" className="max-w-xs" />
      <Statistic title="Planted area (ha)" value={1250} prefix={<LeafIcon className="text-success dark:text-success-light" />} />
    </Space>
  );
}
