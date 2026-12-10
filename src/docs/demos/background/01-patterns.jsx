/**
 * title: Pola
 * title.en: Patterns
 * description: Pola titik, kotak, garis, tanda plus, atau gelombang tipis di belakang isi. Tanpa colors, warnanya garis tinta tipis yang ikut mode gelap. fade membuat pola memudar, mis. edges agar tepinya lembut atau center agar bagian tengah di belakang teks tetap bersih. Ukuran latar diatur lewat className pada Background.
 * description.en: A thin dot, grid, line, plus, or wave pattern behind the content. Without colors it is a faint ink line that follows dark mode. fade lets the pattern fade out, e.g. edges for soft edges or center to keep the middle behind the text clean. Set the size with className on Background.
 * control: variant = dots* | grid | lines | plus | waves
 * control: fade = none | top | bottom | edges* | center
 */
import { Background, Button } from '@/components';

export default function Demo({ variant = 'dots', fade = 'edges' }) {
  return (
    <Background variant={variant} fade={fade} className="rounded-lg border border-line bg-surface dark:border-line-dark dark:bg-surface-dark">
      <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-8 text-center">
        <p className="text-xs font-semibold tracking-wide text-primary-strong uppercase dark:text-primary-light">Portal Pengadaan</p>
        <h3 className="text-2xl font-semibold">Ajukan permintaan barang dalam hitungan menit</h3>
        <p className="max-w-md text-sm text-ink/70 dark:text-ink-dark/75">Isi kebutuhan, pilih anggaran, dan pantau persetujuannya di satu tempat.</p>
        <Button type="primary">Buat permintaan</Button>
      </div>
    </Background>
  );
}
