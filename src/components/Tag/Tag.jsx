import { useState } from 'react';
import { X } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { NAMED_SOLID_COLORS, SOLID_COLORS, textOn } from '../../lib/colors.js';
import { cx } from '../../lib/cx.js';
import { useComponentLocale } from '../ConfigProvider/context.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { X };

const NEUTRAL = ['border-line dark:border-line-dark', 'bg-page text-ink/85 dark:bg-page-dark dark:text-ink-dark/85'];

/** Preset colors as [border color, background + text]: status names, theme colors and a few named colors . */
const COLORS = {
  default: NEUTRAL,
  // status
  success: ['border-success/30', 'bg-success/10 text-success-strong dark:text-success-light'],
  processing: ['border-primary/30', 'bg-primary/10 text-primary-strong dark:text-primary-light'],
  error: ['border-danger/30', 'bg-danger/10 text-danger-strong dark:text-danger-light'],
  warning: ['border-warning/50', 'bg-warning/15 text-amber-700 dark:text-warning'],
  // theme
  primary: ['border-primary/30', 'bg-primary/10 text-primary-strong dark:text-primary-light'],
  secondary: ['border-secondary/30', 'bg-secondary/10 text-secondary-strong dark:text-secondary-light dark:text-ink-dark/75'],
  danger: ['border-danger/30', 'bg-danger/10 text-danger-strong dark:text-danger-light'],
  info: ['border-info/40', 'bg-info/10 text-cyan-700 dark:text-info'],
  // named
  blue: ['border-blue-200 dark:border-blue-500/30', 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'],
  cyan: ['border-cyan-200 dark:border-cyan-500/30', 'bg-cyan-50 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300'],
  green: ['border-green-200 dark:border-green-500/30', 'bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300'],
  geekblue: ['border-indigo-200 dark:border-indigo-500/30', 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'],
  lime: ['border-lime-300 dark:border-lime-500/30', 'bg-lime-50 text-lime-700 dark:bg-lime-500/15 dark:text-lime-300'],
  yellow: ['border-yellow-300 dark:border-yellow-500/30', 'bg-yellow-50 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300'],
  gold: ['border-amber-200 dark:border-amber-500/30', 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'],
  orange: ['border-orange-200 dark:border-orange-500/30', 'bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300'],
  volcano: ['border-orange-300 dark:border-orange-600/30', 'bg-orange-50 text-orange-800 dark:bg-orange-600/15 dark:text-orange-300'],
  red: ['border-red-200 dark:border-red-500/30', 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300'],
  magenta: ['border-pink-200 dark:border-pink-500/30', 'bg-pink-50 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300'],
  purple: ['border-purple-200 dark:border-purple-500/30', 'bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300'],
  gray: NEUTRAL,
};

// solid look: status names map onto the theme colors
const SOLID_ALIAS = { processing: 'primary', error: 'danger', default: 'secondary', gray: 'secondary' };
const solidOf = (color) => {
  const k = SOLID_ALIAS[color] ?? color;
  return SOLID_COLORS[k] ?? NAMED_SOLID_COLORS[k];
};

const base = 'inline-flex h-[22px] max-w-full items-center rounded-sm text-xs leading-5 whitespace-nowrap align-middle [&_svg]:size-3 [&_svg]:shrink-0';

/**
 * Small label for status, category or keywords.
 *
 * @param {string} color          preset ('success' | 'processing' | 'error' | 'warning' | 'default' | theme color |
 *                                'blue' | 'geekblue' | 'cyan' | 'green' | 'lime' | 'yellow' | 'gold' | 'orange' | 'volcano' |
 *                                'red' | 'magenta' | 'purple' | 'gray')
 *                                or any CSS color (solid background; dark text on light hex colors)
 * @param {React.ReactNode} icon  icon before the text
 * @param {'filled'|'outlined'|'solid'|'dot'} variant   look (default filled); filled / outlined / solid (tinted
 *                                without a border / tinted with one / full color), dot: a colored dot before
 *                                plain text, no box, light enough for busy tables
 * @param {boolean} bordered      older prop (true = outlined, false = filled); variant wins when both are given
 * @param {boolean} closable      show a × button
 * @param {React.ReactNode} closeIcon
 * @param {(e) => void} onClose   call e.preventDefault() to keep the tag visible
 */
const DEFAULT_LOCALE = { close: 'Close' };

export default function Tag({ locale: localeProp, color = 'default', variant: variantProp, icon, bordered, closable = false, closeIcon, onClose, className, style, children, ...rest }) {
  const { X } = useIcons(ICONS);
  const locale = useComponentLocale('Tag', DEFAULT_LOCALE, localeProp);
  const [visible, setVisible] = useState(true);
  if (!visible) return null;

  const variant = variantProp ?? (bordered ? 'outlined' : 'filled');
  const preset = COLORS[color];
  const solid = solidOf(color);
  const close = (e) => {
    e.stopPropagation();
    onClose?.(e);
    if (!e.defaultPrevented) setVisible(false);
  };

  return (
    <span
      {...rest}
      // Border color and fill are separate classes, so 'border-transparent' never fights a preset border color.
      className={cx(
        base,
        'border',
        // padding per look (a dot tag has no box); kept out of `base` so classes never conflict
        variant === 'dot' ? 'gap-1.5' : 'gap-1 px-[7px]',
        variant === 'dot'
          ? 'border-transparent text-ink/85 dark:text-ink-dark/85'
          : variant === 'solid'
            ? cx('border-transparent', solid)
            : preset && cx(variant === 'outlined' ? preset[0] : 'border-transparent', preset[1]),
        className
      )}
      style={variant === 'dot' || (preset && (variant !== 'solid' || solid)) ? style : { background: color, borderColor: color, color: textOn(color), ...style }}
    >
      {variant === 'dot' && (
        <span
          aria-hidden="true"
          className={cx('size-1.5 shrink-0 rounded-full', solid?.split(' ')[0])}
          style={solid ? undefined : { background: color }}
        />
      )}
      {icon}
      {children !== undefined && children !== null && <span className="min-w-0 truncate">{children}</span>}
      {(closable || closeIcon) && (
        <button
          type="button"
          aria-label={locale.close}
          onClick={close}
          className="-me-0.5 flex cursor-pointer items-center opacity-60 transition-opacity hover:opacity-100"
        >
          {closeIcon ?? <X />}
        </button>
      )}
    </span>
  );
}

/**
 * Tag that toggles on click, e.g. for category filters.
 *
 * @param {boolean} checked
 * @param {(checked: boolean) => void} onChange
 */
function CheckableTag({ checked = false, onChange, icon, className, children, ...rest }) {
  return (
    <span
      {...rest}
      role="checkbox"
      aria-checked={checked}
      tabIndex={0}
      onClick={() => onChange?.(!checked)}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          onChange?.(!checked);
        }
      }}
      className={cx(
        base,
        'gap-1 px-[7px]',
        'cursor-pointer border border-transparent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
        checked ? 'bg-primary text-white' : 'text-ink/85 hover:text-primary dark:hover:text-primary-light dark:text-ink-dark/85',
        className
      )}
    >
      {icon}
      {children}
    </span>
  );
}

Tag.CheckableTag = CheckableTag;
