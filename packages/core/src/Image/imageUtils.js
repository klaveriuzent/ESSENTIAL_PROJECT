/*
 * Zoom / pan math for the Image preview, kept free of React so tests/image.test.js can run it.
 * Offsets are measured from the center of the viewport, in screen pixels.
 */

export const MIN_SCALE = 0.25;
export const MAX_SCALE = 8;

export const clampScale = (s, min = MIN_SCALE, max = MAX_SCALE) => Math.min(max, Math.max(min, s));

/** Size of the image box after rotating by `rotate` degrees (90 / 270 swap the sides). */
export function rotatedSize(width, height, rotate) {
  const quarter = Math.abs(Math.round(rotate / 90)) % 2 === 1;
  return quarter ? { width: height, height: width } : { width, height };
}

/**
 * Keeps a panned image on screen: while it is larger than the viewport it can move until its edge
 * meets the viewport edge; while it is smaller it stays centered on that axis.
 */
export function clampOffset({ x, y }, { width, height }, scale, viewport) {
  const limitX = Math.max(0, (width * scale - viewport.width) / 2);
  const limitY = Math.max(0, (height * scale - viewport.height) / 2);
  return {
    x: Math.min(limitX, Math.max(-limitX, x)) || 0,
    y: Math.min(limitY, Math.max(-limitY, y)) || 0,
  };
}

/**
 * Zooms to `next` scale while the point under the cursor stays where it is.
 * `point` is the cursor position relative to the viewport center.
 */
export function zoomAt({ scale, x, y }, next, point = { x: 0, y: 0 }) {
  const s = clampScale(next);
  const k = s / scale;
  return { scale: s, x: point.x - (point.x - x) * k, y: point.y - (point.y - y) * k };
}

/** Next zoom step: ×1.5 in, ÷1.5 out, snapping to 1 when it passes it. */
export function stepScale(scale, direction) {
  const next = direction > 0 ? scale * 1.5 : scale / 1.5;
  if ((scale < 1 && next > 1) || (scale > 1 && next < 1)) return 1;
  return clampScale(next);
}

/** CSS transform for the preview image: move, then rotate, then scale (with flips as negative scale). */
export const transformOf = ({ x, y, scale, rotate, flipX, flipY }) =>
  `translate3d(${x}px, ${y}px, 0) rotate(${rotate}deg) scale(${scale * (flipX ? -1 : 1)}, ${scale * (flipY ? -1 : 1)})`;

/** Index after moving `step` within `count` items (wraps when `loop`, otherwise stops at the ends). */
export function stepIndex(index, step, count, loop = false) {
  if (count <= 0) return 0;
  const next = index + step;
  if (loop) return ((next % count) + count) % count;
  return Math.min(count - 1, Math.max(0, next));
}
