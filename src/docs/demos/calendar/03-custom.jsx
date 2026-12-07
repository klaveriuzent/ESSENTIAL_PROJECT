/**
 * title: Atur tampilan, sel, dan header sendiri
 * title.en: Custom look, cells and header
 * description: classNames dan styles mengatur bagian kalender: root, header, title, grid, weekday, cell, cell-date, cell-content, event. fullCellRender(date, info) mengganti seluruh isi sel (sel tetap bisa dipilih), headerRender(info) mengganti bagian atas dengan navigasi buatan sendiri lewat onPrev / onNext / onToday.
 * description.en: classNames and styles style the calendar parts: root, header, title, grid, weekday, cell, cell-date, cell-content, event. fullCellRender(date, info) replaces the whole cell content (the cell can still be picked), headerRender(info) replaces the header with your own navigation through onPrev / onNext / onToday.
 */
import { Button, Calendar, ChevronLeftIcon, ChevronRightIcon } from '@/components';
import { EVENTS } from './_data.js';

const count = EVENTS.reduce((m, e) => m.set(e.date, (m.get(e.date) ?? 0) + 1), new Map());

export default function Demo() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Calendar
        fullscreen={false}
        className="w-full"
        classNames={{ 'cell-date': 'rounded-md', weekday: 'text-primary-strong dark:text-primary-light' }}
        headerRender={({ title, onPrev, onNext, onToday }) => (
          <div className="flex items-center gap-2">
            <Button size="small" type="text" icon={<ChevronLeftIcon />} aria-label="Previous month" onClick={onPrev} />
            <span className="flex-1 text-center text-sm font-semibold">{title}</span>
            <Button size="small" type="text" icon={<ChevronRightIcon />} aria-label="Next month" onClick={onNext} />
            <Button size="small" onClick={onToday}>
              Today
            </Button>
          </div>
        )}
      />
      <Calendar
        fullscreen={false}
        className="w-full"
        fullCellRender={(date, info) =>
          info.type === 'date' ? (
            <span
              className={`flex size-9 flex-col items-center justify-center rounded-md text-sm ${info.selected ? 'bg-primary text-white' : info.inView ? '' : 'text-ink/65 dark:text-ink-dark/65'}`}
            >
              {info.date.getDate()}
              {count.get(date) ? <span className="text-[10px] leading-none opacity-80">{count.get(date)}x</span> : null}
            </span>
          ) : (
            <span className="text-sm">{date}</span>
          )
        }
      />
    </div>
  );
}
