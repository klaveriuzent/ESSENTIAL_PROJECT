/*
 * SelectionBar: the look shared by every framework layer. A bar that shows how many rows are selected and
 * what can be done with them all at once (approve, export, delete). Inline above a list ("top"), or
 * floating at the bottom of the screen ("bottom").
 */
import { cx } from '../cx.ts';

export type SelectionBarPlacement = 'top' | 'bottom';
/** Parts (classNames / styles keys; data-slot="selection-bar-<part>"). */
export type SelectionBarPart = 'root' | 'count' | 'actions' | 'clear' | 'selectAll';

export function selectionBarRootClass(placement: SelectionBarPlacement = 'top', open = true): string {
  if (placement === 'bottom') {
    return cx(
      'fixed bottom-6 left-1/2 z-[1040] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-neutral-900 py-2 ps-4 pe-2 text-sm text-white shadow-xl dark:bg-neutral-700',
      'transition-[opacity,translate] duration-200 motion-reduce:transition-none',
      open ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
    );
  }
  return cx(
    'mb-2 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-primary/25 border-s-4 border-s-primary bg-primary/[.06] py-1.5 ps-3 pe-1.5 text-sm text-ink dark:border-primary-light/30 dark:border-s-primary-light dark:bg-primary/15 dark:text-ink-dark',
    !open && 'hidden'
  );
}

export const SELECTION_BAR_COUNT = 'font-semibold whitespace-nowrap tabular-nums';
export const SELECTION_BAR_ACTIONS = 'ms-auto flex flex-wrap items-center gap-1.5';

/** The "Select all N" / "Clear" text buttons. */
export function selectionBarLinkClass(placement: SelectionBarPlacement = 'top'): string {
  return cx(
    'cursor-pointer rounded-sm whitespace-nowrap underline-offset-2 hover:underline focus-visible:outline-2',
    placement === 'bottom' ? 'text-white/85 hover:text-white focus-visible:outline-white' : 'font-medium text-primary-strong focus-visible:outline-primary dark:text-primary-light'
  );
}

/**
 * The keys that "select all" picks: every row's key that is not disabled, keeping the ones already
 * selected first (so the order of earlier picks stays).
 */
export function selectAllKeys<K>(current: readonly K[], all: readonly K[], disabled: (key: K) => boolean = () => false): K[] {
  const out = [...current];
  const seen = new Set(current);
  for (const k of all) if (!seen.has(k) && !disabled(k)) {
    seen.add(k);
    out.push(k);
  }
  return out;
}
