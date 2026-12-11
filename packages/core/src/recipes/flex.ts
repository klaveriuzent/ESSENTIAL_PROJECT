/*
 * Flex: the look shared by every framework layer. A flex box with named gaps; justify and align take the
 * CSS values (flex-start, center, space-between, ...).
 */
import { cx } from '../cx.ts';

export type FlexGap = 'small' | 'middle' | 'large' | number | string;
export type FlexWrap = boolean | 'wrap' | 'nowrap' | 'wrap-reverse';
/** Parts (classNames / styles keys; data-slot="flex"). Flex has only its root. */
export type FlexPart = 'root';

const GAPS: Record<string, string> = { small: '8px', middle: '16px', large: '24px' };

/** A gap as a CSS length: named sizes, numbers as pixels, other strings as given. */
export function flexGap(gap: FlexGap | null | undefined): string | undefined {
  if (gap === undefined || gap === null || gap === '') return undefined;
  if (typeof gap === 'number') return Number.isFinite(gap) ? `${gap}px` : undefined;
  return GAPS[gap] ?? gap;
}

/** The flex-wrap value of the wrap prop. */
export function flexWrap(wrap: FlexWrap | null | undefined): string | undefined {
  if (wrap === true) return 'wrap';
  if (wrap === false || wrap === null || wrap === undefined) return undefined;
  return wrap;
}

// the usual values get classes (so a className can still change them); others go inline
const JUSTIFY: Record<string, string> = {
  'flex-start': 'justify-start',
  start: 'justify-start',
  'flex-end': 'justify-end',
  end: 'justify-end',
  center: 'justify-center',
  'space-between': 'justify-between',
  'space-around': 'justify-around',
  'space-evenly': 'justify-evenly',
  stretch: 'justify-stretch',
  normal: 'justify-normal',
};
const ALIGN: Record<string, string> = {
  'flex-start': 'items-start',
  start: 'items-start',
  'flex-end': 'items-end',
  end: 'items-end',
  center: 'items-center',
  baseline: 'items-baseline',
  stretch: 'items-stretch',
  normal: 'items-normal',
};
const WRAP: Record<string, string> = { wrap: 'flex-wrap', nowrap: 'flex-nowrap', 'wrap-reverse': 'flex-wrap-reverse' };

export interface FlexLookOptions {
  vertical?: boolean;
  wrap?: FlexWrap;
  justify?: string;
  align?: string;
  flex?: string | number;
  gap?: FlexGap;
}

/** Classes and inline style of a Flex box. */
export function flexLook({ vertical = false, wrap, justify, align, flex, gap }: FlexLookOptions = {}): { className: string; style: Record<string, string> | undefined } {
  const style: Record<string, string> = {};
  const w = flexWrap(wrap);
  const j = justify ? JUSTIFY[justify] : undefined;
  const a = align ? ALIGN[align] : undefined;
  if (justify && !j) style.justifyContent = justify;
  if (align && !a) style.alignItems = align;
  if (w && !WRAP[w]) style.flexWrap = w;
  const g = flexGap(gap);
  if (g) style.gap = g;
  if (flex !== undefined && flex !== null && flex !== '') style.flex = String(flex);
  return {
    className: cx('flex', vertical && 'flex-col', w && WRAP[w], j, a),
    style: Object.keys(style).length ? style : undefined,
  };
}
