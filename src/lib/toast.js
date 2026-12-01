/*
 * Shared engine for the static `message` and `notification` APIs (no JSX needed).
 * One store per kind; its React root is created on the first call, appended to <body>.
 */
import { createElement, useEffect } from 'react';
import { createRoot } from 'react-dom/client';

let seq = 0;

/**
 * @param {React.ComponentType<{ store }>} Host  renders the list (reads store.items via useSyncExternalStore)
 * @param {object} defaults                       initial config, changed later with store.config()
 */
export function createToastStore(Host, defaults) {
  let items = [];
  let config = { ...defaults };
  let root = null;
  let queue = []; // toasts opened before the live region exists; null once it does
  let flushScheduled = false;
  const listeners = new Set();
  const resolvers = new Map(); // key -> resolve() of the promise returned by open()

  const emit = () => listeners.forEach((l) => l());
  const set = (next) => {
    items = next;
    emit();
  };

  function mount() {
    if (root || typeof document === 'undefined') return;
    const host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    root.render(createElement(Host, { store }));
  }

  /** A toast closed while still waiting in the first-call queue never shows: drop it and settle it. */
  function dropQueued(key) {
    const dropped = queue?.filter(([, k]) => k === key) ?? [];
    if (!dropped.length) return false;
    queue = queue.filter(([, k]) => k !== key);
    dropped.at(-1)[0].onClose?.();
    resolvers.get(key)?.(true);
    resolvers.delete(key);
    return true;
  }

  /** Starts the exit animation; the Host calls remove() when it ends. */
  function close(key) {
    if (dropQueued(key)) return;
    if (!items.some((i) => i.key === key && !i.closing)) return;
    set(items.map((i) => (i.key === key ? { ...i, closing: true } : i)));
  }

  function remove(key) {
    const item = items.find((i) => i.key === key);
    if (!item) return;
    set(items.filter((i) => i.key !== key));
    item.onClose?.();
    resolvers.get(key)?.(true);
    resolvers.delete(key);
  }

  /** Adds an item, or updates it in place when one with the same key is shown. Returns a thenable close(). */
  function open(props) {
    mount();
    const key = props.key ?? `toast-${++seq}`;
    // The first toasts wait a moment (in order), so screen readers already know the (empty) live
    // region when the content arrives and announce it. One flush, scheduled by the first entry.
    if (queue) {
      queue.push([props, key]);
      if (!flushScheduled) {
        flushScheduled = true;
        setTimeout(() => {
          const pending = queue;
          queue = null;
          pending.forEach(([p, k]) => add(p, k));
        }, 100);
      }
    } else {
      add(props, key);
    }
    const promise = new Promise((resolve) => {
      const prev = resolvers.get(key);
      resolvers.set(key, (v) => {
        prev?.(v);
        resolve(v);
      });
    });
    const closeFn = () => close(key);
    closeFn.then = (onFulfilled, onRejected) => promise.then(onFulfilled, onRejected);
    return closeFn;
  }

  function add(props, key) {
    const existing = items.find((i) => i.key === key);
    // `version` restarts the item's auto-close timer after an update.
    const item = { duration: config.duration, ...props, key, closing: false, version: (existing?.version ?? 0) + 1 };
    if (existing) {
      set(items.map((i) => (i.key === key ? item : i)));
      return;
    }
    let next = [...items, item];
    if (config.maxCount > 0) {
      // Too many on screen: close the oldest ones.
      const active = next.filter((i) => !i.closing);
      const drop = new Set(active.slice(0, Math.max(0, active.length - config.maxCount)).map((i) => i.key));
      next = next.map((i) => (drop.has(i.key) ? { ...i, closing: true } : i));
    }
    set(next);
  }

  const store = {
    open,
    close,
    remove,
    destroy: (key) => {
      if (key !== undefined) return close(key);
      [...new Set(queue?.map(([, k]) => k))].forEach(dropQueued);
      items.forEach((i) => close(i.key));
    },
    config: (next) => {
      config = { ...config, ...next };
      emit();
    },
    getConfig: () => config,
    getItems: () => items,
    subscribe: (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
  return store;
}

const EXIT_MS = 200;

/** Runs the auto-close timer and removes the item after its exit animation. */
export function useToastLifecycle(store, item, paused = false) {
  const { key, duration, closing, version } = item;
  useEffect(() => {
    if (closing || paused || !(duration > 0)) return undefined;
    const t = setTimeout(() => store.close(key), duration * 1000);
    return () => clearTimeout(t);
  }, [store, key, duration, closing, paused, version]);
  useEffect(() => {
    if (!closing) return undefined;
    const t = setTimeout(() => store.remove(key), EXIT_MS);
    return () => clearTimeout(t);
  }, [store, key, closing]);
}
