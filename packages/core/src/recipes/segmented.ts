/*
 * Segmented: the look shared by every framework layer. A row of options in one grey track; the chosen one
 * sits on a white thumb that slides to the next choice. Each option is a native radio button, so the
 * arrow keys, forms and screen readers work as with any radio group.
 */
import { cx } from '../cx.ts';

export type SegmentedSize = 'small' | 'middle' | 'large';
export type SegmentedShape = 'default' | 'round';
/** Parts (classNames / styles keys; data-slot="segmented-<part>"). */
export type SegmentedPart = 'root' | 'item' | 'label' | 'icon' | 'thumb';
export type SegmentedValue = string | number;

/** An option as given: a plain value (its own label) or an object. */
export interface SegmentedOptionInput<L = unknown, I = unknown> {
  value: SegmentedValue;
  label?: L;
  icon?: I;
  disabled?: boolean;
  /** Native tooltip text. */
  title?: string;
  className?: string;
}

/** An option after normalizing. */
export interface SegmentedOption<L = unknown, I = unknown> {
  value: SegmentedValue;
  label: L | SegmentedValue | undefined;
  icon?: I;
  disabled: boolean;
  title?: string;
  className?: string;
}

/** Options as objects; plain values become { value, label: value }. Duplicated values keep the first. */
export function segmentedOptions<L, I>(options: readonly (SegmentedValue | SegmentedOptionInput<L, I>)[] | null | undefined): SegmentedOption<L, I>[] {
  const out: SegmentedOption<L, I>[] = [];
  const seen = new Set<string>();
  for (const o of options ?? []) {
    const opt: SegmentedOption<L, I> =
      typeof o === 'object' && o !== null
        ? { value: o.value, label: o.label === undefined && o.icon === undefined ? o.value : o.label, icon: o.icon, disabled: !!o.disabled, title: o.title, className: o.className }
        : { value: o, label: o, disabled: false };
    const key = String(opt.value);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(opt);
  }
  return out;
}

/** The chosen value when it is one of the options, else the first enabled option's value (or undefined). */
export function segmentedValue(options: readonly SegmentedOption[], value: SegmentedValue | null | undefined): SegmentedValue | undefined {
  const hit = options.find((o) => o.value === value);
  if (hit) return hit.value;
  return options.find((o) => !o.disabled)?.value;
}

const HEIGHT: Record<SegmentedSize, string> = { small: 'min-h-6 text-xs', middle: 'min-h-8 text-sm', large: 'min-h-10 text-base' };
const PAD: Record<SegmentedSize, string> = { small: 'px-2', middle: 'px-3', large: 'px-4' };

export function segmentedRootClass({ block = false, vertical = false, disabled = false, shape = 'default' }: { block?: boolean; vertical?: boolean; disabled?: boolean; shape?: SegmentedShape } = {}): string {
  return cx(
    'relative isolate max-w-full gap-0.5 bg-black/[.05] p-0.5 text-ink/70 dark:bg-white/[.08] dark:text-ink-dark/70',
    shape === 'round' ? 'rounded-full' : 'rounded-md',
    vertical ? 'inline-flex flex-col' : block ? 'flex' : 'inline-flex',
    !vertical && !block && 'overflow-x-auto',
    disabled && 'cursor-not-allowed opacity-60'
  );
}

export function segmentedItemClass({
  size = 'middle',
  active = false,
  disabled = false,
  block = false,
  vertical = false,
  thumbReady = false,
  shape = 'default',
}: { size?: SegmentedSize; active?: boolean; disabled?: boolean; block?: boolean; vertical?: boolean; thumbReady?: boolean; shape?: SegmentedShape } = {}): string {
  return cx(
    'relative z-10 flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap select-none transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary',
    shape === 'round' ? 'rounded-full' : 'rounded',
    HEIGHT[size] ?? HEIGHT.middle,
    PAD[size] ?? PAD.middle,
    block && !vertical && 'min-w-0 flex-1 basis-0',
    vertical && 'justify-start',
    active
      ? cx('font-medium text-ink dark:text-ink-dark', !thumbReady && 'bg-surface shadow-sm dark:bg-white/15')
      : disabled
        ? 'cursor-not-allowed text-ink/35 dark:text-ink-dark/35'
        : 'hover:bg-black/[.05] hover:text-ink dark:hover:bg-white/[.06] dark:hover:text-ink-dark',
    disabled && 'cursor-not-allowed'
  );
}

/** The sliding white thumb behind the chosen option. */
export function segmentedThumbClass(shape: SegmentedShape = 'default'): string {
  return cx(
    'pointer-events-none absolute z-0 bg-surface shadow-sm transition-[left,top,width,height] duration-200 ease-out motion-reduce:transition-none dark:bg-white/15',
    shape === 'round' ? 'rounded-full' : 'rounded'
  );
}

export const SEGMENTED_LABEL = 'min-w-0 truncate';
export const SEGMENTED_ICON = 'inline-flex shrink-0 items-center [:where(&)_svg]:size-4';
