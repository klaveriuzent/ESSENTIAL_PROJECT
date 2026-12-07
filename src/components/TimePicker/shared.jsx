import { CircleX } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleX };

const CLEAR =
  'hidden shrink-0 cursor-pointer text-ink/65 group-hover/field:flex group-focus-within/field:flex hover:text-ink/70 dark:text-ink-dark/65 dark:hover:text-ink-dark/70 [@media(hover:none)]:flex [&_svg]:size-4';

/** Clear button inside the field box: shown on hover / focus (always on touch screens). `slot`: the field's part helper. */
export function ClearButton({ onClick, label, slot }) {
  const { CircleX } = useIcons(ICONS);
  return (
    <button type="button" aria-label={label} onMouseDown={(e) => e.preventDefault()} onClick={onClick} {...(slot ? slot('clear', CLEAR) : { className: CLEAR })}>
      <CircleX />
    </button>
  );
}

/** Classes of the clock icon, hidden while the clear button shows. */
export const clockClass = (clearable) =>
  clearable
    ? 'size-4 shrink-0 text-ink/65 group-hover/field:hidden group-focus-within/field:hidden dark:text-ink-dark/65 [@media(hover:none)]:hidden'
    : 'size-4 shrink-0 text-ink/65 dark:text-ink-dark/65';

/** classNames / styles with popupClassName / popupStyle merged into the popup part. */
export const withPopup = (classNames, styles, popupClassName, popupStyle) => ({
  classNames: popupClassName ? { ...classNames, popup: [popupClassName, classNames?.popup].filter(Boolean).join(' ') } : classNames,
  styles: popupStyle ? { ...styles, popup: { ...popupStyle, ...styles?.popup } } : styles,
});
