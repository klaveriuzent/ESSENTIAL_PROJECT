/*
 * Affix math: whether content sticks to the top or bottom of its scroll area, and where.
 * Pure function on rectangles, so every framework layer (and the tests) share it.
 */

export interface AffixRect {
  top: number;
  bottom: number;
}

export interface AffixState {
  /** Stuck or not. */
  affixed: boolean;
  /** Fixed-position offsets in viewport pixels when stuck. */
  top?: number;
  bottom?: number;
}

/**
 * Where the content goes.
 * @param placeholder The rectangle of the content's normal place in the page.
 * @param target The rectangle of the scroll area (the window: { top: 0, bottom: innerHeight }).
 * @param viewportHeight window.innerHeight, to turn a bottom edge into a CSS `bottom`.
 * @param offsetTop Stick when the content would go higher than this distance from the area's top.
 * @param offsetBottom Stick when the content would go lower than this distance from the area's bottom.
 */
export function affixState(placeholder: AffixRect, target: AffixRect, viewportHeight: number, offsetTop?: number, offsetBottom?: number): AffixState {
  const useTop = offsetTop !== undefined || offsetBottom === undefined;
  const top = offsetTop ?? 0;
  if (useTop && placeholder.top - target.top < top) return { affixed: true, top: target.top + top };
  if (offsetBottom !== undefined && target.bottom - placeholder.bottom < offsetBottom) {
    return { affixed: true, bottom: viewportHeight - target.bottom + offsetBottom };
  }
  return { affixed: false };
}
