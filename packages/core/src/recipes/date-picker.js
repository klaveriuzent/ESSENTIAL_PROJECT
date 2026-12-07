/*
 * DatePicker and RangePicker look, shared by every framework layer: the field box, the calendar
 * popup, its header / weekday / day cells and footer. The React and Web Components pickers both
 * draw from this, so they look the same. Class strings are written out in full so Tailwind finds them.
 */
import { cx } from '../cx.js';
import { FIELD_SIZES, fieldBox, innerInput } from './field.js';

/** Fixed classes of the DatePicker parts (data-slot="date-picker-<part>"). */
export const DATE_PICKER_PARTS = {
  /** the clear button (both pickers add a show/hide class, see pickerClear) */
  clear: 'shrink-0 cursor-pointer text-ink/65 hover:text-ink/70 dark:text-ink-dark/65 dark:hover:text-ink-dark/70 [&_svg]:size-4',
  /** the text input of the calendar picker */
  input: innerInput,
  popup: 'z-[1050] w-[17.5rem] rounded-md border border-line bg-surface text-sm text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
  header: 'flex items-center gap-0.5 border-b border-line px-2 py-1.5 dark:border-line-dark',
  /** the "Jan 2026" title in the header (no part of its own) */
  title: 'flex-1 text-center font-semibold',
  body: 'grid grid-cols-7 gap-y-1 p-2',
  weekday: 'flex h-7 items-center justify-center text-xs text-ink/65 dark:text-ink-dark/65',
  extra: 'border-t border-line px-3 py-2 dark:border-line-dark',
  footer: 'flex justify-center border-t border-line py-2 dark:border-line-dark',
  /** the Today button in the footer (no part of its own) */
  today:
    'cursor-pointer rounded px-2 py-0.5 text-primary dark:text-primary-light hover:bg-primary/10 disabled:cursor-not-allowed disabled:text-ink/30 dark:disabled:text-ink-dark/30 disabled:hover:bg-transparent',
  /** the icon inside a header button */
  navIcon: 'size-4',
};

/** Fixed classes of the RangePicker parts (data-slot="range-picker-<part>"). */
export const RANGE_PICKER_PARTS = {
  input: cx(innerInput, 'text-center'),
  /** the span around each input (no part of its own) */
  inputBox: 'relative flex min-w-0 flex-1 self-stretch',
  /** the bar under the input being filled */
  activeBar: 'absolute inset-x-1 -bottom-px h-0.5 rounded-full bg-primary',
  separator: 'shrink-0 text-ink/65 dark:text-ink-dark/65',
  clear: 'hidden shrink-0 cursor-pointer text-ink/65 group-hover/field:flex hover:text-ink/70 dark:text-ink-dark/65 dark:hover:text-ink-dark/70 [&_svg]:size-4',
  popup: 'z-[1050] flex max-w-[calc(100vw-1rem)] rounded-md border border-line bg-surface text-sm text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
  presets: 'flex w-36 shrink-0 flex-col gap-0.5 border-r border-line p-2 dark:border-line-dark',
  /** the box around the months, extra and footer (no part of its own) */
  main: 'min-w-0',
  /** the row of months (no part of its own) */
  months: 'flex',
  header: 'mb-1 flex h-8 items-center gap-0.5',
  title: 'flex-1 text-center font-semibold',
  body: 'grid grid-cols-7 gap-y-1',
  weekday: 'flex h-7 items-center justify-center text-xs text-ink/65 dark:text-ink-dark/65',
  /** the box around one day (no part of its own) */
  day: 'relative flex h-8 items-center justify-center',
  extra: 'border-t border-line px-3 py-2 dark:border-line-dark',
  footer: 'flex min-h-9 items-center justify-between gap-3 border-t border-line px-3 py-2 text-xs text-ink/65 dark:border-line-dark dark:text-ink-dark/65',
  footerRange: 'tabular-nums',
  footerDays: 'font-medium text-ink/75 dark:text-ink-dark/75',
  navIcon: 'size-4',
};

/**
 * The field box of a picker (calendar or browser input).
 * @param {{ size?: 'small' | 'middle' | 'large', status?: any, disabled?: boolean, variant?: any, active?: boolean, calendar?: boolean }} options
 *   calendar: the box opens a calendar (text cursor over the whole box)
 * @returns {string}
 */
export function pickerRoot({ size = 'middle', status, disabled, variant, active = false, calendar = true }) {
  const s = FIELD_SIZES[size] ?? FIELD_SIZES.middle;
  return calendar
    ? cx('group/field flex w-full cursor-text items-center gap-2', s.h, s.px, s.text, fieldBox({ status, disabled, variant, active, rounded: 'rounded-md' }))
    : cx('group/field flex w-full items-center gap-2', s.h, s.px, s.text, fieldBox({ status, disabled, variant, rounded: 'rounded-md' }));
}

/**
 * The browser's own input (week / month / time / showTime).
 * @param {boolean} empty
 */
export const nativeInput = (empty) => cx(innerInput, '[color-scheme:light] dark:[color-scheme:dark]', empty && 'text-ink/65 dark:text-ink-dark/65');

/**
 * The clear button of the DatePicker: `native` for the browser-input pickers.
 * @param {boolean} native
 */
export const pickerClear = (native) =>
  cx(DATE_PICKER_PARTS.clear, native ? 'flex opacity-0 group-hover/field:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100' : 'hidden group-hover/field:flex');

/**
 * The calendar icon at the end of the field; it hides on hover while the clear button can show.
 * @param {boolean} clearable
 */
export const pickerSuffix = (clearable) => cx('size-4 shrink-0 text-ink/65 dark:text-ink-dark/65', clearable && 'group-hover/field:hidden');

/**
 * A previous / next button in the calendar header.
 * @param {string | false | null} [extra]
 */
export const pickerNav = (extra) =>
  cx(
    'flex size-7 cursor-pointer items-center justify-center rounded text-ink/65 hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark',
    extra
  );

/**
 * Inline placement of a popup: fixed at `pos`, hidden until it was measured.
 * @param {{ top: number, left: number } | null | undefined} pos
 */
export const popupPlacement = (pos) => ({ position: 'fixed', top: pos?.top ?? 0, left: pos?.left ?? 0, visibility: pos ? 'visible' : 'hidden' });

/**
 * A day of the DatePicker calendar: round; the chosen one is a filled circle, today has a small dot under its number.
 * @param {{ allowed: boolean, selected: boolean, outside: boolean, today: boolean, focused: boolean }} state
 *   focused: the highlighted (keyboard / pointer) day
 * @returns {string}
 */
export function dayCell({ allowed, selected, outside, today, focused }) {
  return cx(
    'relative mx-auto flex size-8 items-center justify-center rounded-full',
    !allowed
      ? 'cursor-not-allowed text-ink/25 dark:text-ink-dark/25'
      : selected
        ? 'cursor-pointer bg-primary font-medium text-white'
        : cx(
            'cursor-pointer',
            outside ? 'text-ink/65 dark:text-ink-dark/65' : today && 'font-semibold text-primary dark:text-primary-light',
            focused ? 'bg-black/5 dark:bg-white/10' : 'hover:bg-black/5 dark:hover:bg-white/10'
          ),
    today && 'after:absolute after:bottom-1 after:size-1 after:rounded-full',
    today && (selected ? 'after:bg-white' : 'after:bg-primary')
  );
}

/**
 * A day of the RangePicker calendar.
 * @param {{ allowed: boolean, end: boolean, today: boolean, cursor: boolean }} state
 *   end: the day is the start or the end of the range; cursor: the keyboard day
 * @returns {string}
 */
export function rangeCell({ allowed, end, today, cursor }) {
  return cx(
    'relative flex size-8 items-center justify-center rounded-full',
    !allowed
      ? 'cursor-not-allowed text-ink/25 dark:text-ink-dark/25'
      : end
        ? 'cursor-pointer bg-primary font-medium text-white'
        : cx('cursor-pointer hover:bg-black/5 dark:hover:bg-white/10', today && 'font-semibold text-primary dark:text-primary-light', cursor && 'ring-1 ring-primary/60 ring-inset'),
    today && 'after:absolute after:bottom-1 after:size-1 after:rounded-full',
    today && (end ? 'after:bg-white' : 'after:bg-primary')
  );
}

/**
 * The band between the two ends of a range; half a cell at each end so the band meets the circles.
 * @param {boolean} isStart
 * @param {boolean} isEnd
 */
export const rangeBand = (isStart, isEnd) => cx('absolute inset-y-0 bg-primary/10 dark:bg-primary/20', isStart ? 'right-0 left-1/2' : isEnd ? 'right-1/2 left-0' : 'inset-x-0');

/**
 * One month of the RangePicker; the second hides on narrow screens.
 * @param {boolean} second
 */
export const rangePanel = (second) => cx('w-[17.5rem] p-2', second && 'hidden sm:block');

/**
 * A quick range button.
 * @param {boolean} active  the value equals this preset
 */
export const rangePreset = (active) =>
  cx(
    'w-full cursor-pointer rounded px-2 py-1.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-40',
    active ? 'bg-primary/10 font-medium text-primary-strong dark:bg-primary/20 dark:text-primary-light' : 'hover:bg-black/5 dark:hover:bg-white/10'
  );
