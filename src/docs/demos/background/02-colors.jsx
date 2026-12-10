/**
 * title: Gradasi, mesh, dan aurora
 * title.en: Gradient, mesh, and aurora
 * description: gradient memadukan warna dari satu sisi ke sisi lain, spotlight memancarkan cahaya lembut dari atas (bernapas pelan saat animated), mesh menaruh beberapa bercak warna lembut, aurora membuat bercak buram yang bergoyang pelan saat animated. grain menambah tekstur bintik halus agar warna tidak terlihat datar. Gerakan otomatis berhenti bila sistem operasi meminta gerakan dikurangi.
 * description.en: gradient blends colors from one side to the other, spotlight casts a soft glow from the top (breathing slowly when animated), mesh places a few soft color spots, aurora makes blurred spots that sway slowly when animated. grain adds a fine texture so the colors do not look flat. Movement stops automatically when the operating system asks for reduced motion.
 * control: variant = gradient | spotlight | mesh | aurora*
 * control: animated = boolean on
 * control: grain = boolean
 */
import { Background, Button, Input } from '@/components';

export default function Demo({ variant = 'aurora', animated = true, grain = false }) {
  return (
    <Background variant={variant} animated={animated} grain={grain} className="rounded-lg bg-page dark:bg-page-dark">
      <div className="flex min-h-80 items-center justify-center p-8">
        <div className="w-full max-w-sm rounded-lg border border-line bg-surface/90 p-6 shadow-sm backdrop-blur dark:border-line-dark dark:bg-surface-dark/90">
          <h3 className="text-lg font-semibold">Masuk</h3>
          <p className="mb-4 text-sm text-ink/70 dark:text-ink-dark/75">Gunakan akun kantor Anda.</p>
          <div className="flex flex-col gap-3">
            <Input placeholder="Email kantor" aria-label="Email kantor" />
            <Input.Password placeholder="Kata sandi" aria-label="Kata sandi" />
            <Button type="primary" block>
              Masuk
            </Button>
          </div>
        </div>
      </div>
    </Background>
  );
}
