/**
 * title: Dasar
 * title.en: Basic
 * description: Setiap anak Carousel adalah satu slide, mis. banner pengumuman di dashboard. Klik titik di bawah untuk melompat, geser di layar sentuh, atau fokus carousel lalu pakai panah kiri/kanan. arrows menambah tombol sebelumnya/berikutnya, draggable membuatnya bisa digeser dengan mouse juga. Bila infinite={false}, carousel berhenti di slide pertama dan terakhir.
 * description.en: Each child of Carousel is one slide, e.g. announcement banners on a dashboard. Click a dot to jump, swipe on touch screens, or focus the carousel and use the left / right arrows. arrows adds previous / next buttons, draggable lets the mouse drag it too. With infinite={false} it stops at the first and last slide.
 * control: arrows = boolean on
 * control: draggable = boolean on
 * control: infinite = boolean on
 */
import { Carousel } from '@/components';
import { SLIDES, Slide } from './_slides.jsx';

export default function Demo({ arrows = true, draggable = true, infinite = true }) {
  return (
    <Carousel arrows={arrows} draggable={draggable} infinite={infinite} className="mx-auto max-w-2xl rounded-xl shadow-sm" aria-label="Pengumuman">
      {SLIDES.map((s) => (
        <Slide key={s.title} {...s} />
      ))}
    </Carousel>
  );
}
