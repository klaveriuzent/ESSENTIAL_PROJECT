/**
 * title: Ikon dan ukuran
 * title.en: Icons and sizes
 * description: icon menambah ikon di depan teks; tanpa teks tombol menjadi kotak. shape="circle" atau "round" mengubah bentuk. size tersedia large, middle (default), dan small.
 * description.en: icon adds an icon before the text; without text the button becomes square. shape="circle" or "round" changes the shape. size can be large, middle (default), or small.
 */
import { Button, DownloadIcon, PlusIcon, SearchIcon } from '@/components';

export default function Demo() {
  return (
    <div className="space-y-3">
      {['large', 'middle', 'small'].map((size) => (
        <div key={size} className="flex flex-wrap items-center gap-2">
          <Button type="primary" size={size} icon={<PlusIcon />}>
            New PO
          </Button>
          <Button size={size} icon={<DownloadIcon />}>
            Export
          </Button>
          <Button size={size} icon={<SearchIcon />} aria-label="Search" />
          <Button type="primary" size={size} shape="circle" icon={<SearchIcon />} aria-label="Search" />
          <Button size={size} shape="round">
            Round
          </Button>
        </div>
      ))}
    </div>
  );
}
