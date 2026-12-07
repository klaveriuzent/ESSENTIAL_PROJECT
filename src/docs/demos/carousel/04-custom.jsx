/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames / styles mengatur bagian Carousel: viewport, track, slide, arrow, dots, dot, indicator (garis di dalam titik). dotRender(index, active) mengganti isi tiap titik, prevArrow / nextArrow mengganti ikon tombol panah.
 * description.en: classNames / styles style the Carousel parts: viewport, track, slide, arrow, dots, dot, indicator (the bar inside a dot). dotRender(index, active) replaces each dot's content, prevArrow / nextArrow replace the arrow icons.
 */
import { ArrowLeftIcon, ArrowRightIcon, Carousel } from '@/components';
import { SLIDES, Slide } from './_slides.jsx';

export default function Demo() {
  return (
    <Carousel
      arrows
      prevArrow={<ArrowLeftIcon className="size-4" />}
      nextArrow={<ArrowRightIcon className="size-4" />}
      dotRender={(i, active) => (
        <span className={active ? 'flex size-5 items-center justify-center rounded-full bg-white text-[10px] font-semibold text-ink' : 'flex size-5 items-center justify-center rounded-full bg-black/60 text-[10px] text-white'}>
          {i + 1}
        </span>
      )}
      className="mx-auto max-w-2xl rounded-2xl shadow-sm"
      classNames={{ arrow: 'bg-white/90 text-ink hover:bg-white', dots: 'bottom-3 gap-1.5' }}
      aria-label="Pengumuman"
    >
      {SLIDES.map((s) => (
        <Slide key={s.title} {...s} />
      ))}
    </Carousel>
  );
}
