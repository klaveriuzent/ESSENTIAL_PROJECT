import { useState, useSyncExternalStore } from 'react';
import { CircleAlert, CircleCheck, CircleX, Info, X } from '../../lib/icons.jsx';
import { cx } from '../../lib/cx.js';
import { createToastStore, useToastLifecycle } from '../../lib/toast.js';

const ICONS = {
  success: <CircleCheck className="text-success" />,
  info: <Info className="text-primary" />,
  warning: <CircleAlert className="text-warning" />,
  error: <CircleX className="text-danger" />,
};

const PLACEMENTS = ['topLeft', 'top', 'topRight', 'bottomLeft', 'bottom', 'bottomRight'];

/** Where each corner sits and which way its cards slide in / out. */
const SPOTS = {
  topLeft: { box: 'left-0 items-start', move: '-translate-x-8' },
  top: { box: 'inset-x-0 items-center', move: '-translate-y-4' },
  topRight: { box: 'right-0 items-end', move: 'translate-x-8' },
  bottomLeft: { box: 'left-0 items-start', move: '-translate-x-8' },
  bottom: { box: 'inset-x-0 items-center', move: 'translate-y-4' },
  bottomRight: { box: 'right-0 items-end', move: 'translate-x-8' },
};
// Static class strings (Tailwind only generates classes it can read in full).
const ENTER = {
  '-translate-x-8': 'starting:-translate-x-8',
  'translate-x-8': 'starting:translate-x-8',
  '-translate-y-4': 'starting:-translate-y-4',
  'translate-y-4': 'starting:translate-y-4',
};

function NotificationItem({ store, item, move }) {
  const [hover, setHover] = useState(false);
  useToastLifecycle(store, item, item.pauseOnHover !== false && hover);
  const title = item.message ?? item.title;
  const actions = item.btn ?? item.actions;
  const icon = item.icon ?? ICONS[item.type];
  const closable = item.closable !== false && item.closeIcon !== null && item.closeIcon !== false;

  return (
    <div
      role={item.type === 'error' || item.type === 'warning' ? 'alert' : 'status'}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={item.onClick}
      className={cx(
        'pointer-events-auto relative flex w-96 max-w-[calc(100vw-32px)] gap-3 rounded-lg bg-surface p-4 text-sm text-ink shadow-lg ring-1 ring-black/5',
        'dark:bg-surface-dark dark:text-ink-dark dark:ring-white/10',
        'transition-[opacity,translate] duration-200 starting:opacity-0',
        ENTER[move],
        item.closing && cx(move, 'opacity-0'),
        item.onClick && 'cursor-pointer',
        item.className
      )}
      style={item.style}
    >
      {icon && <span className="mt-0.5 flex shrink-0 [&_svg]:size-6">{icon}</span>}
      <div className="min-w-0 flex-1 break-words">
        {title && <div className={cx('mb-1 text-base font-medium', closable && 'pr-5')}>{title}</div>}
        {item.description && <div className={cx('text-ink/75 dark:text-ink-dark/75', closable && !title && 'pr-5')}>{item.description}</div>}
        {actions && <div className="mt-3 flex justify-end gap-2">{actions}</div>}
      </div>
      {closable && (
        <button
          type="button"
          aria-label="Close"
          onClick={(e) => {
            e.stopPropagation();
            store.close(item.key);
          }}
          className="absolute top-3 right-3 flex cursor-pointer rounded p-0.5 text-ink/45 transition-colors hover:bg-black/5 hover:text-ink dark:text-ink-dark/45 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-4"
        >
          {item.closeIcon ?? <X />}
        </button>
      )}
    </div>
  );
}

function NotificationHost({ store }) {
  const items = useSyncExternalStore(store.subscribe, store.getItems);
  const config = useSyncExternalStore(store.subscribe, store.getConfig);
  // One live region that always exists, so screen readers announce new cards.
  return (
    <div aria-live="polite">
      {PLACEMENTS.map((placement) => {
        const list = items.filter((i) => (i.placement ?? config.placement) === placement);
        if (!list.length) return null;
        const isTop = placement.startsWith('top');
        const spot = SPOTS[placement];
        return (
          <div
            key={placement}
            className={cx('pointer-events-none fixed z-[2010] flex gap-3 px-4', isTop ? 'flex-col' : 'flex-col-reverse', spot.box)}
            style={isTop ? { top: config.top } : { bottom: config.bottom }}
          >
            {/* newest first; with flex-col-reverse that puts it nearest the bottom edge */}
            {[...list].reverse().map((item) => (
              <NotificationItem key={item.key} store={store} item={item} move={spot.move} />
            ))}
          </div>
        );
      })}
    </div>
  );
}

const store = createToastStore(NotificationHost, { placement: 'topRight', top: 24, bottom: 24, duration: 4.5, maxCount: 0 });

const typed = (type) => (config) => store.open({ ...config, type });

/**
 * Notification card in a corner of the screen.
 *
 *   notification.success({ message: 'PO approved', description: 'PO-2026-0012 was approved by Budi.' });
 *   notification.open({ message: 'New PR', btn: <Button size="small">View</Button>, duration: 0, key: 'pr' });
 */
export const notification = {
  open: (config) => store.open({ ...config }),
  success: typed('success'),
  info: typed('info'),
  warning: typed('warning'),
  error: typed('error'),
  /** Closes one notification by key, or all of them. */
  destroy: (key) => store.destroy(key),
  /** Global settings: { placement, top, bottom, duration, maxCount }. */
  config: (options) => store.config(options),
};

export default notification;
