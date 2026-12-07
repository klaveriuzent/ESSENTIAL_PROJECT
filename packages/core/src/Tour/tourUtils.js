/*
 * Geometry for Tour, kept free of React so tests/tour.test.js can run it.
 */

/**
 * The highlighted area around a target: its rect grown by `padding`, kept inside the viewport.
 * Returns null without a target rect (the step is shown centered, everything dimmed).
 */
export function spotlightRect(rect, padding, viewport) {
  if (!rect) return null;
  const left = Math.max(0, rect.left - padding);
  const top = Math.max(0, rect.top - padding);
  const right = Math.min(viewport.width, rect.right + padding);
  const bottom = Math.min(viewport.height, rect.bottom + padding);
  if (right <= left || bottom <= top) return null; // fully off screen
  return { left, top, width: right - left, height: bottom - top, right, bottom };
}

/** Panel position for a step without a target: centered in the viewport. */
export function centered(panel, viewport) {
  return {
    left: Math.max(8, (viewport.width - panel.width) / 2),
    top: Math.max(8, (viewport.height - panel.height) / 2),
  };
}

/** Resolves a step target: an element, a ref ({ current }), or a function returning either. */
export function resolveTarget(target) {
  const value = typeof target === 'function' ? target() : target;
  if (!value) return null;
  if (typeof value === 'object' && 'current' in value) return value.current ?? null;
  return value;
}

/** Clamps a step index into the step list. */
export const clampStep = (i, count) => Math.min(Math.max(0, count - 1), Math.max(0, i ?? 0));
