import { useSyncExternalStore } from 'react';
import { CircleAlert, CircleCheck, CircleX, Info, Loader2 } from '../../lib/icons.tsx';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { createToastStore, useToastLifecycle } from '../../lib/toast.ts';
import { getDetachedIcons, pickIcons } from '../ConfigProvider/icons.ts';
import { mergeProps, slots } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { IconSet } from '../ConfigProvider/icons.ts';
import type { ToastConfig, ToastHandle, ToastItem, ToastKey, ToastProps, ToastStore } from '../../lib/toast.ts';
import type { MouseEvent, ReactNode } from 'react';

/** Kind of a message; sets its icon and stripe color. */
export type MessageType = 'success' | 'info' | 'warning' | 'error' | 'loading';

/** Parts of a message (classNames / styles keys; data-slot="message-<part>"). */
export type MessagePart = 'root' | 'icon' | 'content';

/** message.open(config), or the object form of message.success(...) and the others. */
export interface MessageConfig extends ToastProps, PartProps<MessagePart> {
  /** Message type */
  type?: MessageType;
  /** Message text */
  content?: ReactNode;
  /** Seconds before it closes; 0 = stays open. @default 3 */
  duration?: number;
  /** A message with the same key is updated in place */
  key?: ToastKey;
  /** Custom icon */
  icon?: ReactNode;
  /** Called when the message is clicked */
  onClick?: (e: MouseEvent<HTMLDivElement>) => void;
  /** Called after it closes */
  onClose?: () => void;
}

/** message.config(options): global settings; the look keys go under each message's own. */
export interface MessageGlobalConfig extends PartProps<MessagePart> {
  /** Distance from the top of the window (px). @default 8 */
  top?: number;
  /** Default seconds before a message closes. @default 3 */
  duration?: number;
  /** Most messages shown at once; 0 = no limit. @default 0 */
  maxCount?: number;
}

/** The store-wide settings with their defaults filled in. */
interface MessageStoreConfig extends ToastConfig, Omit<MessageGlobalConfig, 'duration' | 'maxCount'> {
  top: number;
}

type MessageStore = ToastStore<MessageConfig, MessageStoreConfig>;

/** message.success / info / warning / error / loading: (content, duration?, onClose?) or (config). */
export type MessageMethod = (content: ReactNode | MessageConfig, duration?: number | (() => void), onClose?: () => void) => ToastHandle;

/** The static message API. */
export interface MessageApi {
  /** Shows a message from a config object */
  open: (config: MessageConfig) => ToastHandle;
  /** Green check message */
  success: MessageMethod;
  /** Blue info message */
  info: MessageMethod;
  /** Yellow warning message */
  warning: MessageMethod;
  /** Red error message */
  error: MessageMethod;
  /** Spinner message; pass duration 0 and call the returned function to close it */
  loading: MessageMethod;
  /** Closes one message by key, or all of them. */
  destroy: (key?: ToastKey) => void;
  /** Global settings: { top, duration, maxCount, className, style, classNames, styles }. */
  config: (options: MessageGlobalConfig) => void;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert, CircleCheck, CircleX, Info, Loader2 };

/** The icon of each message type, drawn with the given icon set. */
function typeIcon(type: MessageType | undefined, I: IconSet<typeof ICONS>): ReactNode {
  if (type === 'success') return <I.CircleCheck className="text-success dark:text-success-light" />;
  if (type === 'info') return <I.Info className="text-primary dark:text-primary-light" />;
  if (type === 'warning') return <I.CircleAlert className="text-warning" />;
  if (type === 'error') return <I.CircleX className="text-danger dark:text-danger-light" />;
  if (type === 'loading') return <I.Loader2 className="animate-spin text-primary dark:text-primary-light" />;
  return undefined;
}
// colored stripe on the left edge, the same accent the library uses on Alert and Card
const STRIPE: Record<MessageType, string> = {
  success: 'border-l-success',
  info: 'border-l-primary',
  warning: 'border-l-warning',
  error: 'border-l-danger',
  loading: 'border-l-primary',
};

/** The look keys of message.config() (className, style, classNames, styles) under the item's own. */
function itemLook(config: MessageStoreConfig, item: ToastItem<MessageConfig>): ToastItem<MessageConfig> {
  const { className, style, classNames, styles } = config;
  if (!className && !style && !classNames && !styles) return item;
  return mergeProps({ className, style, classNames, styles }, item);
}

function MessageItem({ store, item: own }: { store: MessageStore; item: ToastItem<MessageConfig> }) {
  useToastLifecycle(store, own);
  const config = useSyncExternalStore(store.subscribe, store.getConfig);
  const item = itemLook(config, own);
  const slot = slots('message', item);
  const icon = item.icon ?? typeIcon(item.type, pickIcons(ICONS, getDetachedIcons()));
  return (
    <div
      role={item.type === 'error' || item.type === 'warning' ? 'alert' : 'status'}
      onClick={item.onClick}
      {...slot(
        'root',
        cx(
        'pointer-events-auto flex max-w-[calc(100vw-32px)] min-w-56 items-center gap-2.5 rounded-md border-l-4 bg-surface py-2.5 pr-4 pl-3 text-sm text-ink shadow-lg shadow-black/10 ring-1 ring-black/5',
        'dark:bg-surface-dark dark:text-ink-dark dark:ring-white/10 [&_svg]:size-4 [&_svg]:shrink-0',
        (item.type ? STRIPE[item.type] : undefined) ?? 'border-l-primary',
        'transition-[opacity,translate] duration-200 starting:-translate-y-2 starting:opacity-0',
        item.closing && '-translate-y-2 opacity-0'
        )
      )}
    >
      {icon && <span {...slot('icon', 'flex shrink-0')}>{icon}</span>}
      <span {...slot('content', 'min-w-0 break-words')}>{item.content}</span>
    </div>
  );
}

function MessageHost({ store }: { store: MessageStore }) {
  const items = useSyncExternalStore(store.subscribe, store.getItems);
  const { top } = useSyncExternalStore(store.subscribe, store.getConfig);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 z-[2010] flex flex-col items-center gap-2 px-4" style={{ top }}>
      {items.map((item) => (
        <MessageItem key={item.key} store={store} item={item} />
      ))}
    </div>
  );
}

const store = createToastStore<MessageConfig, MessageStoreConfig>(MessageHost, { top: 8, duration: 3, maxCount: 0 });

/** Accepts two call styles: (content, duration?, onClose?) or ({ content, duration, ... }). */
const isMessageConfig = (value: unknown): value is MessageConfig => !!value && typeof value === 'object' && !Array.isArray(value) && 'content' in value;

function call(type: MessageType, content: ReactNode | MessageConfig, duration?: number | (() => void), onClose?: () => void): ToastHandle {
  const isConfig = isMessageConfig(content);
  const props: MessageConfig = isConfig ? { ...content } : { content };
  if (!isConfig && typeof duration === 'function') {
    onClose = duration;
    duration = undefined;
  }
  // a function is left here only next to a config object (an untyped call); passed on as before
  if (duration !== undefined) props.duration = duration as number;
  if (onClose) props.onClose = onClose;
  return store.open({ ...props, type: props.type ?? type });
}

/**
 * Global feedback at the top of the page that closes by itself.
 *
 *   message.success('Saved');
 *   const hide = message.loading('Sending...', 0);  hide();
 *   message.open({ type: 'error', content: 'Failed', duration: 5, key: 'save' });
 *   await message.success('Done');  // resolves after it closes
 *   message.info({ content: 'Note', classNames: { root, icon, content }, styles: { ... } });
 *     parts carry data-slot="message" / "message-<part>"; message.config({ classNames }) sets defaults
 */
export const message: MessageApi = {
  open: (config) => store.open({ ...config }),
  success: (content, duration, onClose) => call('success', content, duration, onClose),
  info: (content, duration, onClose) => call('info', content, duration, onClose),
  warning: (content, duration, onClose) => call('warning', content, duration, onClose),
  error: (content, duration, onClose) => call('error', content, duration, onClose),
  loading: (content, duration, onClose) => call('loading', content, duration, onClose),
  /** Closes one message by key, or all of them. */
  destroy: (key) => store.destroy(key),
  /** Global settings: { top, duration, maxCount, className, style, classNames, styles }. */
  config: (options) => store.config(options),
};

export default message;
