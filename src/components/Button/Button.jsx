import { Loader2 } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx } from '../../lib/cx.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Loader2 };

/*
 * Look per color x variant. The older `type` + `danger` props map onto
 * the same table (see TYPE_LOOK), so both APIs render identically. Class strings are written out in
 * full so Tailwind can find them.
 */
const surface = 'bg-surface dark:bg-surface-dark';
const LOOKS = {
  default: {
    solid: 'border-transparent bg-ink text-white hover:bg-ink/85 dark:bg-ink-dark dark:text-ink dark:hover:bg-ink-dark/85',
    // the plain button: a light shadow, and on hover a grey tint (not a colored border)
    outlined: `border-line ${surface} text-ink shadow-xs shadow-black/5 hover:border-ink/25 hover:bg-page dark:border-line-dark dark:text-ink-dark dark:hover:border-ink-dark/30 dark:hover:bg-white/5`,
    dashed: `border-dashed border-line ${surface} text-ink hover:border-ink/35 hover:bg-page dark:border-line-dark dark:text-ink-dark dark:hover:border-ink-dark/40 dark:hover:bg-white/5`,
    filled: 'border-transparent bg-black/5 text-ink hover:bg-black/10 dark:bg-white/10 dark:text-ink-dark dark:hover:bg-white/15',
    text: 'border-transparent text-ink hover:bg-black/5 dark:text-ink-dark dark:hover:bg-white/10',
    link: 'border-transparent text-ink hover:text-primary dark:hover:text-primary-light dark:text-ink-dark',
  },
  primary: {
    solid: 'border-transparent bg-primary text-white shadow-xs shadow-primary/30 hover:bg-primary/90',
    outlined: `border-primary ${surface} text-primary dark:text-primary-light hover:bg-primary/5`,
    dashed: `border-dashed border-primary ${surface} text-primary dark:text-primary-light hover:bg-primary/5`,
    filled: 'border-transparent bg-primary/10 text-primary-strong dark:text-primary-light hover:bg-primary/20 dark:bg-primary/20 dark:hover:bg-primary/30',
    text: 'border-transparent text-primary dark:text-primary-light hover:bg-primary/10',
    link: 'border-transparent text-primary dark:text-primary-light hover:text-primary/75 dark:hover:text-primary-light/75',
  },
  danger: {
    solid: 'border-transparent bg-danger text-white shadow-xs shadow-danger/30 hover:bg-danger/90',
    outlined: `border-danger ${surface} text-danger dark:text-danger-light hover:bg-danger/5`,
    dashed: `border-dashed border-danger ${surface} text-danger dark:text-danger-light hover:bg-danger/5`,
    filled: 'border-transparent bg-danger/10 text-danger-strong dark:text-danger-light hover:bg-danger/20 dark:bg-danger/20 dark:hover:bg-danger/30',
    text: 'border-transparent text-danger-strong dark:text-danger-light hover:bg-danger/10',
    link: 'border-transparent text-danger dark:text-danger-light hover:text-danger/75 dark:hover:text-danger-light/75',
  },
  success: {
    solid: 'border-transparent bg-success text-white shadow-xs shadow-success/30 hover:bg-success/90',
    outlined: `border-success ${surface} text-success dark:text-success-light hover:bg-success/5`,
    dashed: `border-dashed border-success ${surface} text-success dark:text-success-light hover:bg-success/5`,
    filled: 'border-transparent bg-success/10 text-success-strong dark:text-success-light hover:bg-success/20 dark:bg-success/20 dark:hover:bg-success/30',
    text: 'border-transparent text-success dark:text-success-light hover:bg-success/10',
    link: 'border-transparent text-success dark:text-success-light hover:text-success/75 dark:hover:text-success-light/75',
  },
  warning: {
    solid: 'border-transparent bg-warning text-ink hover:bg-warning/85',
    outlined: `border-warning ${surface} text-amber-700 hover:bg-warning/10 dark:text-warning`,
    dashed: `border-dashed border-warning ${surface} text-amber-700 hover:bg-warning/10 dark:text-warning`,
    filled: 'border-transparent bg-warning/15 text-amber-700 hover:bg-warning/25 dark:bg-warning/20 dark:text-warning dark:hover:bg-warning/30',
    text: 'border-transparent text-amber-700 hover:bg-warning/15 dark:text-warning',
    link: 'border-transparent text-amber-700 hover:text-amber-700/75 dark:text-warning',
  },
};
/** `type` as [variant, color without danger]. */
const TYPE_LOOK = {
  primary: ['solid', 'primary'],
  default: ['outlined', 'default'],
  dashed: ['dashed', 'default'],
  text: ['text', 'default'],
  link: ['link', 'primary'],
};

const SIZES = {
  small: { box: 'h-6 gap-1 text-sm', px: 'px-2', square: 'w-6', icon: '[&_svg]:size-3.5' },
  middle: { box: 'h-8 gap-1.5 text-sm', px: 'px-4', square: 'w-8', icon: '[&_svg]:size-4' },
  large: { box: 'h-10 gap-2 text-base', px: 'px-4', square: 'w-10', icon: '[&_svg]:size-[1.15rem]' },
};

/**
 * Button.
 *
 * @param {'primary'|'default'|'dashed'|'text'|'link'} type
 * @param {boolean} danger           red variant of the type
 * @param {'solid'|'outlined'|'dashed'|'filled'|'text'|'link'} variant   look; filled = soft tinted
 *                                   background without a border. Wins over `type` when given
 * @param {'default'|'primary'|'danger'|'success'|'warning'} color  color for `variant`
 * @param {'large'|'middle'|'small'} size
 * @param {React.ReactNode} icon     e.g. icon={<Plus />}
 * @param {'default'|'circle'|'round'} shape
 * @param {boolean} loading          shows a spinner and blocks clicks
 * @param {boolean} block            full width
 * @param {'button'|'submit'|'reset'} htmlType
 * @param {string} href              renders a link instead of a button
 */
export default function Button({
  type = 'default',
  danger = false,
  variant: variantProp,
  color: colorProp,
  size = 'middle',
  icon,
  shape = 'default',
  loading = false,
  disabled = false,
  block = false,
  htmlType = 'button',
  href,
  target,
  onClick,
  className,
  children,
  ...rest // aria-label, title, data-*, ... reach the element
}) {
  const { Loader2 } = useIcons(ICONS);
  const s = SIZES[size] ?? SIZES.middle;
  const iconOnly = (icon || loading) && (children === undefined || children === null || children === '');
  const [typeVariant, typeColor] = TYPE_LOOK[type] ?? TYPE_LOOK.default;
  const variant = LOOKS.default[variantProp] ? variantProp : typeVariant;
  const color = LOOKS[colorProp] ? colorProp : danger ? 'danger' : typeColor;
  const classes = cx(
    'inline-flex shrink-0 cursor-pointer [&_svg]:shrink-0 items-center justify-center border whitespace-nowrap transition-colors select-none',
    'focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none',
    'disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50',
    LOOKS[color][variant],
    s.box,
    s.icon,
    // only one padding class at a time, so they never fight
    iconOnly ? s.square : variant === 'link' ? 'px-0' : s.px,
    shape === 'circle' ? 'rounded-full' : shape === 'round' ? 'rounded-full' : 'rounded-md',
    block && 'w-full',
    loading && 'cursor-wait opacity-80',
    className
  );
  const content = (
    <>
      {loading ? <Loader2 className="animate-spin" /> : icon}
      {children}
    </>
  );

  // While loading, a click does nothing: preventDefault also stops a submit button from submitting
  // its form (mouse or Enter key) and a link from navigating. The button stays focusable.
  const handleClick = (e) => {
    if (loading) {
      e.preventDefault();
      return;
    }
    onClick?.(e);
  };

  if (href) {
    return (
      <a {...rest} href={disabled ? undefined : href} target={target} aria-disabled={disabled || undefined} aria-busy={loading || undefined} onClick={handleClick} className={classes}>
        {content}
      </a>
    );
  }
  return (
    <button {...rest} type={htmlType} disabled={disabled} aria-busy={loading || undefined} onClick={handleClick} className={classes}>
      {content}
    </button>
  );
}
