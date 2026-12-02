import { useSyncExternalStore } from 'react';
import { CircleAlert, CircleCheck, CircleX, Info, Loader2 } from '../../lib/icons.jsx';
import { cx } from '../../lib/cx.js';
import { createToastStore, useToastLifecycle } from '../../lib/toast.js';

const ICONS = {
  success: <CircleCheck className="text-success" />,
  info: <Info className="text-primary" />,
  warning: <CircleAlert className="text-warning" />,
  error: <CircleX className="text-danger" />,
  loading: <Loader2 className="animate-spin text-primary" />,
};

function MessageItem({ store, item }) {
  useToastLifecycle(store, item);
  return (
    <div
      role={item.type === 'error' || item.type === 'warning' ? 'alert' : 'status'}
      onClick={item.onClick}
      className={cx(
        'pointer-events-auto flex max-w-[calc(100vw-32px)] items-center gap-2 rounded-lg bg-surface px-3 py-2 text-sm text-ink shadow-lg ring-1 ring-black/5',
        'dark:bg-surface-dark dark:text-ink-dark dark:ring-white/10 [&_svg]:size-4 [&_svg]:shrink-0',
        'transition-[opacity,translate] duration-200 starting:-translate-y-2 starting:opacity-0',
        item.closing && '-translate-y-2 opacity-0',
        item.className
      )}
      style={item.style}
    >
      {item.icon ?? ICONS[item.type]}
      <span className="min-w-0 break-words">{item.content}</span>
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
  /** Global settings: { top, duration, maxCount }. */
  config: (options) => store.config(options),
};

export default message;
