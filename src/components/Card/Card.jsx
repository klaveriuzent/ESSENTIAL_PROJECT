import { ROUNDED, SHADOW, cx, unless } from '../../lib/cx.js';

const THEME = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];
const colorVar = (c) => (THEME.includes(c) ? `var(--color-${c})` : c);

/**
 * Content card.
 *
 * @param {React.ReactNode} title
 * @param {React.ReactNode} extra      content on the right of the header (links, buttons)
 * @param {React.ReactNode[]} actions  bottom action bar, items split into equal columns
 * @param {'elevated'|'outlined'|'borderless'|'filled'|'accent'} variant   look: elevated (default) = shadow
 *        without a border, outlined = thin border, borderless = light shadow,
 *        filled = soft grey background without a border, accent = outlined with a thick colored strip on the left (see `color`)
 * @param {string} color               accent strip color: a theme color ('primary', 'success', ...) or any CSS color
 * @param {boolean} bordered           older prop: true = outlined, false = borderless; variant wins when both are given
 * @param {'default'|'small'} size
 * @param {boolean} loading            shows a placeholder instead of the content
 * @param {boolean} hoverable          lifts the card on hover
 */
export default function Card({ title, extra, actions, variant: variantProp, color = 'primary', bordered, size = 'default', loading = false, hoverable = false, className, children }) {
  const small = size === 'small';
  const variant = variantProp ?? (bordered === undefined ? 'elevated' : bordered ? 'outlined' : 'borderless');
  const filled = variant === 'filled';
  // header / action bar dividers: a hairline that suits the card's background
  const divider = filled ? 'border-black/5 dark:border-white/10' : 'border-line dark:border-line-dark';
  return (
    <div
      className={cx(
        'overflow-hidden',
        filled ? 'bg-page dark:bg-white/5' : 'bg-surface dark:bg-surface-dark',
        unless(className, 'rounded-md', ROUNDED),
        (variant === 'outlined' || variant === 'accent') && 'border border-line dark:border-line-dark',
        variant === 'accent' && 'border-l-4',
        variant === 'borderless' && unless(className, 'shadow-sm', SHADOW),
        variant === 'elevated' && unless(className, 'shadow-md shadow-black/5 ring-1 ring-black/5 dark:ring-white/10', SHADOW),
        hoverable && (variant === 'elevated' ? 'transition-shadow hover:shadow-lg' : 'transition-shadow hover:shadow-md'),
        className
      )}
      style={variant === 'accent' ? { borderLeftColor: colorVar(color) } : undefined}
    >
      {(title || extra) && (
        <div
          className={cx(
            'flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-b',
            divider,
            small ? 'min-h-10 px-3 py-1.5' : 'min-h-14 px-4 py-2'
          )}
        >
          <div className={cx('min-w-0 truncate font-semibold', small ? 'text-sm' : 'text-base')}>{title}</div>
          {extra && <div className="ml-auto flex shrink-0 flex-wrap items-center gap-1">{extra}</div>}
        </div>
      )}
      <div className={small ? 'p-3' : 'p-4'}>
        {loading ? (
          <div className="animate-pulse space-y-3" aria-busy="true">
            <div className="h-3 w-3/4 rounded bg-black/10 dark:bg-white/10" />
            <div className="h-3 rounded bg-black/10 dark:bg-white/10" />
            <div className="h-3 w-5/6 rounded bg-black/10 dark:bg-white/10" />
          </div>
        ) : (
          children
        )}
      </div>
      {actions?.length > 0 && (
        <ul
          className={cx(
            'flex divide-x border-t',
            filled ? 'divide-black/5 border-black/5 dark:divide-white/10 dark:border-white/10' : 'divide-line border-line bg-page/60 dark:divide-line-dark dark:border-line-dark dark:bg-page-dark/60'
          )}
        >
          {actions.map((a, i) => (
            <li key={i} className="flex flex-1 justify-center py-2.5 text-ink/60 dark:text-ink-dark/60">
              {a}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
