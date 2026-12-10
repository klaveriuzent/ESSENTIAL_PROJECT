/*
 * Compare: the logic shared by the React component and <eui-compare>, with no framework in it.
 * Two layers of the same size on top of each other (before over after); a divider at `value` percent
 * shows the before layer on one side and the after layer on the other.
 */

/** horizontal: before on the left, after on the right (the divider moves sideways); vertical: before on top. */
export type CompareLayout = 'horizontal' | 'vertical';

/** A position as a whole-ish percent 0..100 (anything else: the fallback). */
export function comparePercent(v: unknown, fallback = 50): number {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  if (typeof n !== 'number' || !Number.isFinite(n)) return fallback;
  return Math.round(Math.min(100, Math.max(0, n)) * 100) / 100;
}

/** clip-path of the before layer: only the part before the divider shows. */
export const compareClip = (value: number, layout: CompareLayout = 'horizontal'): string =>
  layout === 'vertical' ? `inset(0 0 ${100 - value}% 0)` : `inset(0 ${100 - value}% 0 0)`;

/** The position under a pointer, from the box of the compare area. */
export function pointerPercent(clientX: number, clientY: number, box: { left: number; top: number; width: number; height: number }, layout: CompareLayout = 'horizontal'): number {
  const size = layout === 'vertical' ? box.height : box.width;
  if (!(size > 0)) return 50;
  const at = layout === 'vertical' ? clientY - box.top : clientX - box.left;
  return comparePercent((at / size) * 100);
}

/**
 * The new position for a key on the handle, or null for other keys. Arrows move by `step`
 * (left / up go towards before), PageUp / PageDown by 10 steps, Home / End to the ends.
 */
export function compareKey(key: string, value: number, step = 1): number | null {
  const s = step > 0 ? step : 1;
  const moves: Record<string, number> = { ArrowLeft: -s, ArrowUp: -s, ArrowRight: s, ArrowDown: s, PageDown: -s * 10, PageUp: s * 10 };
  if (key in moves) return comparePercent(value + moves[key]);
  if (key === 'Home') return 0;
  if (key === 'End') return 100;
  return null;
}
