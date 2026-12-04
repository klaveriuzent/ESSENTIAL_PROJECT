/**
 * title: Autoplay & fade
 * title.en: Autoplay & fade
 * description: autoplay membuatnya berpindah sendiri tiap autoplaySpeed ms; { dotDuration: true } mengisi titik aktif seiring waktu. Autoplay berhenti sementara saat kursor di atasnya, saat difokus dengan keyboard, saat digeser, dan bila pengguna memilih kurangi gerakan di sistemnya. effect="fade" memudarkan slide alih-alih menggeser.
 * description.en: autoplay moves on by itself every autoplaySpeed ms; { dotDuration: true } fills the active dot as the time runs. It pauses while hovered, keyboard-focused, dragged, and when the user's system asks for reduced motion. effect="fade" fades slides instead of sliding them.
 * control: effect = scrollx | fade
 */
import { Carousel } from '@/components';
import { SLIDES, Slide } from './_slides.jsx';

export default function Demo({ effect = 'scrollx' }) {
  return (
    <Carousel key={effect} autoplay={{ dotDuration: true }} autoplaySpeed={4000} effect={effect} arrows className="mx-auto max-w-2xl rounded-xl shadow-sm" aria-label="Pengumuman">
      {SLIDES.map((s) => (
        <Slide key={s.title} {...s} />
      ))}
    </Carousel>
  );
}
