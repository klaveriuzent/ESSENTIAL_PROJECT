import { useState, useSyncExternalStore } from 'react';
import { CircleAlert, CircleCheck, CircleX, Info, X } from '../../lib/icons.tsx';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { createToastStore, useToastLifecycle } from '../../lib/toast.ts';
import { getDetachedIcons, pickIcons } from '../ConfigProvider/icons.ts';
import { mergeProps, slots } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ToastConfig, ToastHandle, ToastItem, ToastKey, ToastProps, ToastStore } from '../../lib/toast.ts';
import type { MouseEvent, ReactNode } from 'react';

/** Kind of a notification; sets its icon and top strip color. */
export type NotificationType = 'success' | 'info' | 'warning' | 'error';

/** Screen corner (or edge) of a notification. */
export type NotificationPlacement = 'topLeft' | 'top' | 'topRight' | 'bottomLeft' | 'bottom' | 'bottomRight';

/** Parts of a notification (classNames / styles keys; data-slot="notification-<part>"). */
export type NotificationPart = 'root' | 'strip' | 'icon' | 'content' | 'title' | 'description' | 'actions' | 'close';

/** notification.open / success / info / warning / error (config). */
export interface NotificationConfig extends ToastProps, PartProps<NotificationPart> {
  /** Title (title also works) */
  message?: ReactNode;
  /** Title; other name for message */
  title?: ReactNode;
  /** Explanation below the title */
  description?: ReactNode;
  /** Buttons below the content (actions also works) */
  btn?: ReactNode;
  /** Buttons below the content; other name for btn */
  actions?: ReactNode;
  /** Kind; set by notification.success / info / warning / error */
  type?: NotificationType;
  /** Screen corner. @default 'topRight' */
  placement?: NotificationPlacement;
  /** Seconds before it closes; 0 = stays open. @default 4.5 */
  duration?: number;
  /** Pause the timer while the pointer is over it. @default true */
  pauseOnHover?: boolean;
  /** To update or close a specific notification */
  key?: ToastKey;
  /** Custom icon */
  icon?: ReactNode;
  /** Show the close button. @default true */
  closable?: boolean;
  /** Close button icon; closeIcon={null} hides the button */
  closeIcon?: ReactNode;
  /** Called when the card is clicked */
  onClick?: (e: MouseEvent<HTMLDivElement>) => void;
  /** Called after it closes */
  onClose?: () => void;
}

/** notification.config(options): global settings; the look keys go under each card's own. */
export interface NotificationGlobalConfig extends PartProps<NotificationPart> {
  /** Default screen corner. @default 'topRight' */
  placement?: NotificationPlacement;
  /** Distance from the top for top placements (px). @default 24 */
  top?: number;
  /** Distance from the bottom for bottom placements (px). @default 24 */
  bottom?: number;
  /** Default seconds before a card closes. @default 4.5 */
  duration?: number;
  /** Most cards shown at once; 0 = no limit. @default 0 */
  maxCount?: number;
  /** Default close button icon; null hides it */
  closeIcon?: ReactNode;
  /** Texts (the close button label); ConfigProvider sets it from its locale */
  locale?: ComponentLocaleProp<'Notification'>;
}

/** The store-wide settings with their defaults filled in. */
interface NotificationStoreConfig extends ToastConfig, Omit<NotificationGlobalConfig, 'duration' | 'maxCount' | 'placement' | 'top' | 'bottom'> {
  placement: NotificationPlacement;
  top: number;
  bottom: number;
}

type NotificationStore = ToastStore<NotificationConfig, NotificationStoreConfig>;

/** notification.success / info / warning / error. */
export type NotificationMethod = (config: NotificationConfig) => ToastHandle;

/** The static notification API. */
export interface NotificationApi {
  /** Shows a notification from a config object */
  open: NotificationMethod;
  /** Green check notification */
  success: NotificationMethod;
  /** Blue info notification */
  info: NotificationMethod;
  /** Yellow warning notification */
  warning: NotificationMethod;
  /** Red error notification */
  error: NotificationMethod;
  /** Closes one notification by key, or all of them. */
  destroy: (key?: ToastKey) => void;
  /** Global settings: { placement, top, bottom, duration, maxCount, className, style, classNames, styles, closeIcon }. */
  config: (options: NotificationGlobalConfig) => void;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert, CircleCheck, CircleX, Info, X };
const TYPE_ICON: Record<NotificationType, keyof typeof ICONS> = { success: 'CircleCheck', info: 'Info', warning: 'CircleAlert', error: 'CircleX' };
/** Per type: the strip along the top edge and the tinted square behind the icon. */
const TONES: Record<NotificationType, { strip: string | null; tile: string }> = {
  success: { strip: 'bg-success', tile: 'bg-success/10 text-success-strong dark:text-success-light' },
  info: { strip: 'bg-primary', tile: 'bg-primary/10 text-primary-strong dark:text-primary-light' },
  warning: { strip: 'bg-warning', tile: 'bg-warning/15 text-warning' },
  error: { strip: 'bg-danger', tile: 'bg-danger/10 text-danger-strong dark:text-danger-light' },
};
const NEUTRAL: { strip: string | null; tile: string } = { strip: null, tile: 'bg-black/5 text-ink/70 dark:bg-white/10 dark:text-ink-dark/70' };

const PLACEMENTS: NotificationPlacement[] = ['topLeft', 'top', 'topRight', 'bottomLeft', 'bottom', 'bottomRight'];

/** Where each corner sits and which way its cards slide in / out. */
const SPOTS: Record<NotificationPlacement, { box: string; move: string }> = {
  topLeft: { box: 'left-0 items-start', move: '-translate-x-8' },
  top: { box: 'inset-x-0 items-center', move: '-translate-y-4' },
  topRight: { box: 'right-0 items-end', move: 'translate-x-8' },
  bottomLeft: { box: 'left-0 items-start', move: '-translate-x-8' },
  bottom: { box: 'inset-x-0 items-center', move: 'translate-y-4' },
  bottomRight: { box: 'right-0 items-end', move: 'translate-x-8' },
};
// Static class strings (Tailwind only generates classes it can read in full).
const ENTER: Record<string, string | undefined> = {
  '-translate-x-8': 'starting:-translate-x-8',
  'translate-x-8': 'starting:translate-x-8',
  '-translate-y-4': 'starting:-translate-y-4',
  'translate-y-4': 'starting:translate-y-4',
};

/** The look keys of notification.config() (className, style, classNames, styles, closeIcon) under the item's own. */
function itemLook(config: NotificationStoreConfig, item: ToastItem<NotificationConfig>): ToastItem<NotificationConfig> {
  const { className, style, classNames, styles, closeIcon } = config;
  if (!className && !style && !classNames && !styles && closeIcon === undefined) return item;
  return mergeProps({ className, style, classNames, styles, closeIcon }, item);
}

function NotificationItem({
  store,
  item: own,
  move,
  config,
}: {
  store: NotificationStore;
  item: ToastItem<NotificationConfig>;
  move: string;
  config: NotificationStoreConfig;
}) {
  const [hover, setHover] = useState(false);
  useToastLifecycle(store, own, own.pauseOnHover !== false && hover);
  const item = itemLook(config, own);
  const slot = slots('notification', item);
  const title = item.message ?? item.title;
  const actions = item.btn ?? item.actions;
  const I = pickIcons(ICONS, getDetachedIcons());
  const TypeIcon = item.type ? I[TYPE_ICON[item.type]] : undefined;
  const icon = item.icon ?? (TypeIcon && <TypeIcon />);
  const tone = (item.type ? TONES[item.type] : undefined) ?? NEUTRAL;
  const closable = item.closable !== false && item.closeIcon !== null && item.closeIcon !== false;

  return (
    <div
      role={item.type === 'error' || item.type === 'warning' ? 'alert' : 'status'}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={item.onClick}
      {...slot(
        'root',
        cx(
        'pointer-events-auto relative flex w-96 max-w-[calc(100vw-32px)] gap-3 overflow-hidden rounded-md bg-surface p-4 text-sm text-ink shadow-lg shadow-black/10 ring-1 ring-black/5',
        'dark:bg-surface-dark dark:text-ink-dark dark:ring-white/10',
        'transition-[opacity,translate] duration-200 starting:opacity-0',
        ENTER[move],
        item.closing && cx(move, 'opacity-0'),
        item.onClick && 'cursor-pointer'
        )
      )}
    >
      {tone.strip && <span aria-hidden="true" {...slot('strip', cx('absolute inset-x-0 top-0 h-1', tone.strip))} />}
      {icon && <span {...slot('icon', cx('flex size-9 shrink-0 items-center justify-center rounded-md [&_svg]:size-5', tone.tile))}>{icon}</span>}
      <div {...slot('content', 'min-w-0 flex-1 self-center break-words')}>
        {title && <div {...slot('title', cx('font-semibold', !!item.description && 'mb-0.5', closable && 'pr-5'))}>{title}</div>}
        {item.description && <div {...slot('description', cx('text-ink/70 dark:text-ink-dark/70', closable && !title && 'pr-5'))}>{item.description}</div>}
        {actions && <div {...slot('actions', 'mt-3 flex gap-2')}>{actions}</div>}
      </div>
      {closable && (
        <button
          type="button"
          aria-label={store.getConfig().locale?.close ?? 'Close'}
          onClick={(e) => {
            e.stopPropagation();
            store.close(item.key);
          }}
          {...slot(
            'close',
            'absolute top-3 right-3 flex cursor-pointer rounded p-0.5 text-ink/65 transition-colors hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-4'
          )}
        >
          {item.closeIcon ?? <I.X />}
        </button>
      )}
    </div>
  );
}

function NotificationHost({ store }: { store: NotificationStore }) {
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
              <NotificationItem key={item.key} store={store} item={item} move={spot.move} config={config} />
            ))}
          </div>
        );
      })}
    </div>
  );
}

const store = createToastStore<NotificationConfig, NotificationStoreConfig>(NotificationHost, { placement: 'topRight', top: 24, bottom: 24, duration: 4.5, maxCount: 0 });

const typed =
  (type: NotificationType): NotificationMethod =>
  (config) => store.open({ ...config, type });

/**
 * Notification card in a corner of the screen.
 *
 *   notification.success({ message: 'PO approved', description: 'PO-2026-0012 was approved by Budi.' });
 *   notification.open({ message: 'New PR', btn: <Button size="small">View</Button>, duration: 0, key: 'pr' });
 *   classNames / styles per part: root, strip, icon, content, title, description, actions, close
 *   (parts carry data-slot="notification" / "notification-<part>"); notification.config({ classNames }) sets defaults
 */
export const notification: NotificationApi = {
  open: (config) => store.open({ ...config }),
  success: typed('success'),
  info: typed('info'),
  warning: typed('warning'),
  error: typed('error'),
  /** Closes one notification by key, or all of them. */
  destroy: (key) => store.destroy(key),
  /** Global settings: { placement, top, bottom, duration, maxCount, className, style, classNames, styles, closeIcon }. */
  config: (options) => store.config(options),
};

export default notification;
