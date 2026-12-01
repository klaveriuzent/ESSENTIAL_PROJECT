import { Loader2 } from 'lucide-react';
import { cx } from '../../lib/cx.js';

// Colors per type, with and without `danger`.
const TYPES = {
  primary: {
    normal: 'border-transparent bg-primary text-white hover:bg-primary/85',
    danger: 'border-transparent bg-danger text-white hover:bg-danger/85',
  },
  default: {
    normal:
      'border-line bg-surface text-ink hover:border-primary hover:text-primary dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
    danger: 'border-danger bg-surface text-danger hover:bg-danger/5 dark:bg-surface-dark',
  },
  dashed: {
    normal:
      'border-dashed border-line bg-surface text-ink hover:border-primary hover:text-primary dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
    danger: 'border-dashed border-danger bg-surface text-danger hover:bg-danger/5 dark:bg-surface-dark',
  },
  text: {
    normal: 'border-transparent text-ink hover:bg-black/5 dark:text-ink-dark dark:hover:bg-white/10',
    danger: 'border-transparent text-danger hover:bg-danger/10',
  },
  link: {
    normal: 'border-transparent text-primary hover:text-primary/75',
    danger: 'border-transparent text-danger hover:text-danger/75',
  },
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
  const s = SIZES[size] ?? SIZES.middle;
  const iconOnly = (icon || loading) && (children === undefined || children === null || children === '');
  const classes = cx(
    'inline-flex shrink-0 cursor-pointer [&_svg]:shrink-0 items-center justify-center border whitespace-nowrap transition-colors select-none',
    'focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none',
    'disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50',
    TYPES[type]?.[danger ? 'danger' : 'normal'] ?? TYPES.default.normal,
    s.box,
    s.icon,
    // only one padding class at a time, so they never fight
    iconOnly ? s.square : type === 'link' ? 'px-0' : s.px,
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
