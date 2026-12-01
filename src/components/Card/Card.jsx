import { ROUNDED, SHADOW, cx, unless } from '../../lib/cx.js';

/**
 * Content card.
 *
 * @param {React.ReactNode} title
 * @param {React.ReactNode} extra      content on the right of the header (links, buttons)
 * @param {React.ReactNode[]} actions  bottom action bar, items split into equal columns
 * @param {boolean} bordered
 * @param {'default'|'small'} size
 * @param {boolean} loading            shows a placeholder instead of the content
 * @param {boolean} hoverable          lifts the card on hover
 */
export default function Card({ title, extra, actions, bordered = true, size = 'default', loading = false, hoverable = false, className, children }) {
  const small = size === 'small';
  return (
    <div
      className={cx(
        'overflow-hidden bg-surface dark:bg-surface-dark',
        unless(className, 'rounded-md', ROUNDED),
        bordered ? 'border border-line dark:border-line-dark' : unless(className, 'shadow-sm', SHADOW),
        hoverable && 'transition-shadow hover:shadow-md',
        className
      )}
    >
      {(title || extra) && (
        <div
          className={cx(
            'flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-b border-line dark:border-line-dark',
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
        <ul className="flex divide-x divide-line border-t border-line bg-page/60 dark:divide-line-dark dark:border-line-dark dark:bg-page-dark/60">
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
