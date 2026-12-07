/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian field dan panel (root, input, suffix, popup, column, column-title, cell, footer, now, ok, ...), juga di TimePicker.RangePicker (ditambah separator). renderExtraFooter menambah isi di panel di atas tombol Sekarang / OK, dan popupClassName sama dengan classNames.popup. Setiap bagian bertanda data-slot (time-picker, time-picker-cell, ...) untuk CSS sendiri.
 * description.en: classNames and styles style the parts of the field and the panel (root, input, suffix, popup, column, column-title, cell, footer, now, ok, ...), also on TimePicker.RangePicker (plus separator). renderExtraFooter adds content to the panel above the Now / OK buttons, and popupClassName is the same as classNames.popup. Every part carries data-slot (time-picker, time-picker-cell, ...) for your own CSS.
 */
import { TimePicker } from '@/components';

const hint = () => <span className="text-xs text-ink/65 dark:text-ink-dark/65">Jam kerja 08:00 - 17:00</span>;

export default function Demo() {
  return (
    <div className="grid max-w-sm gap-4">
      <TimePicker
        aria-label="Jam kirim"
        minuteStep={15}
        className="w-44"
        renderExtraFooter={hint}
        classNames={{ input: 'font-medium', popup: 'rounded-xl', column: 'w-16', 'column-title': 'font-medium uppercase', cell: 'rounded-full' }}
        styles={{ footer: { justifyContent: 'flex-end', gap: 8 } }}
      />
      <TimePicker.RangePicker
        aria-label="Jam rapat"
        minuteStep={30}
        renderExtraFooter={hint}
        popupClassName="rounded-xl"
        classNames={{ separator: 'px-1 text-primary dark:text-primary-light', ok: 'px-4' }}
      />
    </div>
  );
}
