/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian tombol warna dan panel (root, swatch, text, popup, panel, area, track, preview, presets, preset-title, preset, clear, ...). panelRender membungkus panel, mis. untuk menambah catatan di bawahnya. Setiap bagian bertanda data-slot (color-picker, color-picker-panel, ...) untuk CSS sendiri; popup hanya menerima class / style.
 * description.en: classNames and styles style the parts of the color button and the panel (root, swatch, text, popup, panel, area, track, preview, presets, preset-title, preset, clear, ...). panelRender wraps the panel, e.g. to add a note below it. Every part carries data-slot (color-picker, color-picker-panel, ...) for your own CSS; the popup takes only the class / style.
 */
import { ColorPicker } from '@/components';

export default function Demo() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <ColorPicker
        defaultValue="#0d6efd"
        showText
        aria-label="Warna tema"
        className="rounded-full pr-3"
        presets={[{ label: 'Warna status', colors: ['#198754', '#ffc107', '#dc3545', '#6c757d'] }]}
        classNames={{ swatch: 'rounded-full', popup: 'rounded-xl', area: 'h-28', 'preset-title': 'uppercase tracking-wide', preset: 'rounded-full' }}
        styles={{ text: { fontFamily: 'inherit' } }}
      />
      <ColorPicker
        defaultValue="#198754"
        aria-label="Warna label"
        panelRender={(panel) => (
          <div>
            {panel}
            <p className="border-t border-line px-3 py-2 text-xs text-ink/65 dark:border-line-dark dark:text-ink-dark/65">Pilih warna yang tetap terbaca di mode gelap.</p>
          </div>
        )}
      />
    </div>
  );
}
