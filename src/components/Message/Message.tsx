import { useSyncExternalStore } from 'react';
import { CircleAlert, CircleCheck, CircleX, Info, Loader2 } from '../../lib/icons.tsx';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { createToastStore, useToastLifecycle } from '../../lib/toast.ts';
import { getDetachedIcons, pickIcons } from '../ConfigProvider/icons.ts';
import { mergeProps, slots } from '../ConfigProvider/componentProps.ts';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert, CircleCheck, CircleX, Info, Loader2 };

/** The icon of each message type, drawn with the given icon set. */
function typeIcon(type, I) {
  if (type === 'success') return <I.CircleCheck className="text-success dark:text-success-light" />;
  if (type === 'info') return <I.Info className="text-primary dark:text-primary-light" />;
  if (type === 'warning') return <I.CircleAlert className="text-warning" />;
  if (type === 'error') return <I.CircleX className="text-danger dark:text-danger-light" />;
  if (type === 'loading') return <I.Loader2 className="animate-spin text-primary dark:text-primary-light" />;
  return undefined;
}
// colored stripe on the left edge, the same accent the kit uses on Alert and Card
const STRIPE = {
  success: 'border-l-success',
  info: 'border-l-primary',
  warning: 'border-l-warning',
  error: 'border-l-danger',
  loading: 'border-l-primary',
};

/** The look keys of message.config() (className, style, classNames, styles) under the item's own. */
function itemLook(config, item) {
  const { className, style, classNames, styles } = config;
  if (!className && !style && !classNames && !styles) return item;
  return mergeProps({ className, style, classNames, styles }, item);
}

function MessageItem({ store, item: own }) {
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
        STRIPE[item.type] ?? 'border-l-primary',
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

function MessageHost({ store }) {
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

const store = createToastStore(MessageHost, { top: 8, duration: 3, maxCount: 0 });

/** Accepts two call styles: (content, duration?, onClose?) or ({ content, duration, ... }). */
function call(type, content, duration, onClose) {
  const isConfig = content && typeof content === 'object' && !Array.isArray(content) && 'content' in content;
  const props = isConfig ? { ...content } : { content };
  if (!isConfig && typeof duration === 'function') {
    onClose = duration;
    duration = undefined;
  }
  if (duration !== undefined) props.duration = duration;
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
export const message = {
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
