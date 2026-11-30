/*
 * Positioning for floating popups (Tooltip, Popover, Popconfirm, Dropdown).
 * Placement names: top, topLeft, topRight, bottom, bottomLeft, bottomRight,
 * left, leftTop, leftBottom, right, rightTop, rightBottom.
 */

const OPPOSITE = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
const MARGIN = 8; // keep this much space from the viewport edge

/** 'topLeft' -> ['top', 'Left']; 'right' -> ['right', ''] */
function split(placement) {
  const side = ['top', 'bottom', 'left', 'right'].find((s) => placement.startsWith(s)) ?? 'top';
  return [side, placement.slice(side.length)];
}

function place(rect, w, h, side, align, gap) {
  let top;
  let left;
  if (side === 'top' || side === 'bottom') {
    top = side === 'top' ? rect.top - gap - h : rect.bottom + gap;
    left = align === 'Left' ? rect.left : align === 'Right' ? rect.right - w : rect.left + rect.width / 2 - w / 2;
  } else {
    left = side === 'left' ? rect.left - gap - w : rect.right + gap;
    top = align === 'Top' ? rect.top : align === 'Bottom' ? rect.bottom - h : rect.top + rect.height / 2 - h / 2;
  }
  return { top, left };
}

const fits = ({ top, left }, w, h) =>
  top >= MARGIN && left >= MARGIN && top + h <= window.innerHeight - MARGIN && left + w <= window.innerWidth - MARGIN;

/**
 * Where to put a popup of size (w, h) next to `rect`.
 * Flips to the opposite side when it does not fit, then keeps it inside the viewport.
 * Returns { top, left, placement, arrowX?, arrowY } (arrow offsets are relative to the popup).
 */
export function computePosition(rect, w, h, placement = 'top', gap = 8) {
  let [side, align] = split(placement);
  let pos = place(rect, w, h, side, align, gap);
  if (!fits(pos, w, h)) {
    const flipped = place(rect, w, h, OPPOSITE[side], align, gap);
    if (fits(flipped, w, h)) {
      side = OPPOSITE[side];
      pos = flipped;
    }
  }
  const left = Math.max(MARGIN, Math.min(pos.left, window.innerWidth - w - MARGIN));
  const top = Math.max(MARGIN, Math.min(pos.top, window.innerHeight - h - MARGIN));
  const clamp = (v, size) => Math.max(12, Math.min(v, size - 12));
  return {
    top,
    left,
    placement: side + align,
    side,
    // the arrow points at the trigger's center even when the popup was shifted to stay on screen
    arrowX: side === 'top' || side === 'bottom' ? clamp(rect.left + rect.width / 2 - left, w) : undefined,
    arrowY: side === 'left' || side === 'right' ? clamp(rect.top + rect.height / 2 - top, h) : undefined,
  };
}

/** Inline style + class for a small rotated-square arrow on the given side of the popup. */
export function arrowStyle(pos, size = 8) {
  if (!pos) return { style: { display: 'none' } };
  const half = size / 2;
  const style = { width: size, height: size };
  if (pos.side === 'top') Object.assign(style, { bottom: -half, left: pos.arrowX - half });
  if (pos.side === 'bottom') Object.assign(style, { top: -half, left: pos.arrowX - half });
  if (pos.side === 'left') Object.assign(style, { right: -half, top: pos.arrowY - half });
  if (pos.side === 'right') Object.assign(style, { left: -half, top: pos.arrowY - half });
  return { style, className: 'absolute rotate-45' };
}
