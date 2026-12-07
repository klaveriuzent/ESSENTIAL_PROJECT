import { Loader2 } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { textOn } from '@klaveriuzent/essential-ui-core/colors.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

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
/*
 * Any CSS color (color="#7c3aed"): the color goes in the --btn-color variable (and readable text for the
 * solid look in --btn-text), these classes read it. In dark mode the text is mixed with white so a dark
 * color stays readable on the dark surface.
 */
const lift = 'dark:text-[color-mix(in_srgb,var(--btn-color)_55%,white)]';
const CUSTOM_LOOK = {
  solid: 'border-transparent bg-(--btn-color) text-(--btn-text) shadow-xs shadow-black/10 hover:bg-[color-mix(in_srgb,var(--btn-color)_85%,white)]',
  outlined: `border-(--btn-color) ${surface} text-(--btn-color) ${lift} hover:bg-[color-mix(in_srgb,var(--btn-color)_6%,transparent)] dark:hover:bg-[color-mix(in_srgb,var(--btn-color)_15%,transparent)]`,
  dashed: `border-dashed border-(--btn-color) ${surface} text-(--btn-color) ${lift} hover:bg-[color-mix(in_srgb,var(--btn-color)_6%,transparent)] dark:hover:bg-[color-mix(in_srgb,var(--btn-color)_15%,transparent)]`,
  filled: `border-transparent bg-[color-mix(in_srgb,var(--btn-color)_12%,transparent)] text-(--btn-color) ${lift} hover:bg-[color-mix(in_srgb,var(--btn-color)_20%,transparent)] dark:bg-[color-mix(in_srgb,var(--btn-color)_22%,transparent)] dark:hover:bg-[color-mix(in_srgb,var(--btn-color)_32%,transparent)]`,
  text: `border-transparent text-(--btn-color) ${lift} hover:bg-[color-mix(in_srgb,var(--btn-color)_10%,transparent)] dark:hover:bg-[color-mix(in_srgb,var(--btn-color)_18%,transparent)]`,
  link: `border-transparent text-(--btn-color) ${lift} hover:text-[color-mix(in_srgb,var(--btn-color)_70%,transparent)] dark:hover:text-[color-mix(in_srgb,var(--btn-color)_50%,white)]`,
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
 * @param {'default'|'primary'|'danger'|'success'|'warning'|string} color  color for `variant`, or any CSS
 *                                   color such as '#7c3aed' (also works with `type`)
 * @param {'large'|'middle'|'small'} size
 * @param {React.ReactNode} icon     e.g. icon={<Plus />}
 * @param {'default'|'circle'|'round'} shape
 * @param {boolean} loading          shows a spinner and blocks clicks
 * @param {boolean} block            full width
 * @param {'button'|'submit'|'reset'} htmlType
 * @param {string} href              renders a link instead of a button
 * @param {object} classNames / styles   class / style per part: root, icon, label, spinner
 *                                       (parts carry data-slot="button-<part>")
 * Defaults for every Button can come from <ConfigProvider components={{ Button: {...} }}>.
 */
export default function Button(props) {
  const {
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
  style,
  classNames,
  styles,
  children,
  ...rest // aria-label, title, data-*, ... reach the element
  } = useComponentProps('Button', props);
  const slot = slots('button', { className, style, classNames, styles });
  const { Loader2 } = useIcons(ICONS);
  const s = SIZES[size] ?? SIZES.middle;
  const iconOnly = (icon || loading) && (children === undefined || children === null || children === '');
  const [typeVariant, typeColor] = TYPE_LOOK[type] ?? TYPE_LOOK.default;
  const variant = LOOKS.default[variantProp] ? variantProp : typeVariant;
  // a color that is not a theme name is a CSS color
  const customColor = typeof colorProp === 'string' && colorProp && !LOOKS[colorProp] ? colorProp : null;
  const color = LOOKS[colorProp] ? colorProp : danger ? 'danger' : typeColor;
  const classes = cx(
    'inline-flex shrink-0 cursor-pointer [&_svg]:shrink-0 items-center justify-center border whitespace-nowrap transition-colors select-none',
    'focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none',
    'disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50',
    customColor ? CUSTOM_LOOK[variant] : LOOKS[color][variant],
    s.box,
    s.icon,
    // only one padding class at a time, so they never fight
    iconOnly ? s.square : variant === 'link' ? 'px-0' : s.px,
    shape === 'circle' ? 'rounded-full' : shape === 'round' ? 'rounded-full' : 'rounded-md',
    block && 'w-full',
    loading && 'cursor-wait opacity-80'
  );
  const rootProps = slot('root', classes, customColor ? { '--btn-color': customColor, '--btn-text': textOn(customColor) } : undefined);
  const hasLabel = children !== undefined && children !== null && children !== '' && children !== false;
  const content = (
    <>
      {loading ? (
        <span {...slot('spinner', 'inline-flex shrink-0 animate-spin')}>
          <Loader2 />
        </span>
      ) : (
        icon && <span {...slot('icon', 'inline-flex shrink-0 items-center')}>{icon}</span>
      )}
      {hasLabel && <span {...slot('label')}>{children}</span>}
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
      <a {...rest} href={disabled ? undefined : href} target={target} aria-disabled={disabled || undefined} aria-busy={loading || undefined} onClick={handleClick} {...rootProps}>
        {content}
      </a>
    );
  }
  return (
    <button {...rest} type={htmlType} disabled={disabled} aria-busy={loading || undefined} onClick={handleClick} {...rootProps}>
      {content}
    </button>
  );
}
