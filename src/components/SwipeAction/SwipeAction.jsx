import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { cx } from '../../lib/cx.js';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { allowedOffset, gestureAxis, isFullSwipe, resist, settle, velocityOf } from './swipeUtils.js';

const DEFAULT_LOCALE = {
  actions: 'Actions',
};

// action colors: background + text, full literal classes for Tailwind
const COLORS = {
  success: 'bg-success text-white',
  danger: 'bg-danger text-white',
  warning: 'bg-warning text-ink',
  primary: 'bg-primary text-white',
  info: 'bg-info text-ink',
  default: 'bg-neutral-500 text-white dark:bg-neutral-600',
};

const REDUCE = '(prefers-reduced-motion: reduce)';
const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.(REDUCE).matches;

/** Short vibration where the device supports it, the "click" felt when a full swipe locks in. */
const buzz = () => {
  try {
    navigator.vibrate?.(8);
  } catch {
    /* not allowed (e.g. no user gesture yet) */
  }
};

/**
 * A row or card that slides sideways to uncover actions, e.g. swipe right to approve, left to reject.
 * Works with touch and mouse drag; keyboard users Tab to the actions (the row slides open to show
 * them) and Esc closes it.
 *
 * @param {{ key, text, icon?, color?, onClick? }[]} leftActions    uncovered by swiping right
 * @param {{ key, text, icon?, color?, onClick? }[]} rightActions   uncovered by swiping left
 * @param {boolean|'left'|'right'} fullSwipe   a long swipe runs the outer action (default true = both sides)
 * @param {number} fullRatio     share of the row width a full swipe needs (0.6)
 * @param {boolean} closeOnAction  slide back after an action ran (default true)
 * @param {(action, side) => void} onAction    any action ran (tap or full swipe)
 * @param {(side|null) => void} onOpenChange   a side was uncovered or closed
 * @param {boolean} disabled
 * @param ref    { open(side), close() }
 */
export default function SwipeAction({
  leftActions = [],
  rightActions = [],
  fullSwipe = true,
  fullRatio = 0.6,
  closeOnAction = true,
  onAction,
  onOpenChange,
  disabled = false,
  locale: localeProp,
  ref,
  className,
  style,
  children,
}) {
  const locale = useComponentLocale('SwipeAction', DEFAULT_LOCALE, localeProp);
  const rootRef = useRef(null);
  const leftRef = useRef(null);
  const rightRef = useRef(null);
  const [x, setX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [sizes, setSizes] = useState({ left: 0, right: 0, width: 0 });
  const [full, setFull] = useState(false);
  const [leaving, setLeaving] = useState(null); // side flying out after a full swipe
  const drag = useRef(null);
  const openSide = useRef(null);
  const swallowClick = useRef(false);

  const fullSides = fullSwipe === true ? { left: true, right: true } : fullSwipe ? { [fullSwipe]: true } : {};
  const geometry = { ...sizes, fullSwipe: fullSides, fullRatio };

  // measure the action groups and the row
  useLayoutEffect(() => {
    const measure = () =>
      setSizes({
        left: leftRef.current?.scrollWidth ?? 0,
        right: rightRef.current?.scrollWidth ?? 0,
        width: rootRef.current?.offsetWidth ?? 0,
      });
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    if (rootRef.current) ro.observe(rootRef.current);
    return () => ro.disconnect();
  }, [leftActions.length, rightActions.length]);

  const report = (side) => {
    if (openSide.current === side) return;
    openSide.current = side;
    onOpenChange?.(side);
  };

  const close = () => {
    setX(0);
    setFull(false);
    report(null);
  };
  const open = (side) => {
    const size = side === 'left' ? sizes.left : sizes.right;
    if (!size) return;
    setX(side === 'left' ? size : -size);
    report(side);
  };

  useImperativeHandle(ref, () => ({ open, close }));

  const run = (action, side) => {
    action.onClick?.();
    onAction?.(action, side);
    if (closeOnAction) close();
  };

  // tap outside closes an open row
  useEffect(() => {
    if (x === 0 || dragging) return undefined;
    const onDown = (e) => {
      if (!rootRef.current?.contains(e.target)) close();
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [x, dragging]); // eslint-disable-line react-hooks/exhaustive-deps

  const onPointerDown = (e) => {
    if (disabled || leaving) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, start: x, axis: null, samples: [{ x: e.clientX, t: e.timeStamp }] };
  };

  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (!d.axis) {
      d.axis = gestureAxis(dx, dy);
      if (!d.axis) return;
      if (d.axis === 'vertical') {
        drag.current = null; // a scroll: let the page have it
        return;
      }
      e.currentTarget.setPointerCapture?.(e.pointerId);
      setDragging(true);
    }
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    if (d.samples.length > 8) d.samples.shift();
    const raw = allowedOffset(d.start + dx, sizes);
    const next = resist(raw, sizes.width * 0.9);
    const nowFull = isFullSwipe(next, geometry);
    if (nowFull !== full) {
      if (nowFull) buzz();
      setFull(nowFull);
    }
    setX(next);
  };

  const onPointerUp = (e) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.axis) return;
    setDragging(false);
    swallowClick.current = true;
    setTimeout(() => (swallowClick.current = false), 0);
    const v = e.type === 'pointerup' ? velocityOf(d.samples) : 0;
    const outcome = settle(x, v, geometry);
    if (outcome.type === 'trigger') {
      const list = outcome.side === 'left' ? leftActions : rightActions;
      const action = outcome.side === 'left' ? list[0] : list[list.length - 1];
      setFull(false);
      if (!action) return close();
      // fly out, then run the action
      setLeaving(outcome.side);
      setX(outcome.side === 'left' ? sizes.width : -sizes.width);
      setTimeout(
        () => {
          setLeaving(null);
          run(action, outcome.side);
          if (!closeOnAction) open(outcome.side);
        },
        reducedMotion() ? 0 : 220
      );
    } else if (outcome.type === 'open') {
      setFull(false);
      open(outcome.side);
    } else close();
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape' && x !== 0) {
      e.stopPropagation();
      close();
      rootRef.current?.querySelector('[data-swipe-content]')?.focus?.();
    }
  };

  // keyboard focus on a hidden action slides its side open so it can be seen
  const onActionFocus = (side) => (e) => {
    if (e.currentTarget.matches(':focus-visible') && !dragging) open(side);
  };

  const group = (actions, side) => {
    if (!actions.length) return null;
    const shown = side === 'left' ? Math.max(0, x) : Math.max(0, -x);
    const isFull = full || leaving === side;
    return (
      <div
        ref={side === 'left' ? leftRef : rightRef}
        role="group"
        aria-label={locale.actions}
        className={cx('absolute inset-y-0 flex', side === 'left' ? 'left-0' : 'right-0', (side === 'left' ? x < 0 : x > 0) && 'invisible')}
        style={{ width: Math.max(shown, side === 'left' ? sizes.left : sizes.right) || undefined }}
      >
        {actions.map((a, i) => {
          // the outer action (first on the left, last on the right) takes the whole row on a full swipe;
          // DOM order = visual order, so Tab goes left to right
          const outer = side === 'left' ? i === 0 : i === actions.length - 1;
          return (
            <button
              key={a.key ?? i}
              type="button"
              tabIndex={disabled ? -1 : 0}
              onFocus={onActionFocus(side)}
              onClick={() => run(a, side)}
              className={cx(
                'flex min-w-18 cursor-pointer flex-col items-center justify-center gap-1 px-3 text-xs font-medium transition-[flex-grow,filter] duration-200 outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset motion-reduce:transition-none',
                COLORS[a.color] ?? COLORS.default,
                outer ? 'grow' : 'grow-0',
                isFull && !outer && 'hidden'
              )}
              style={COLORS[a.color] || !a.color ? undefined : { background: a.color, color: '#fff' }}
            >
              {a.icon && <span className={cx('flex transition-transform duration-200 motion-reduce:transition-none [&_svg]:size-5', isFull && outer && 'scale-125')}>{a.icon}</span>}
              <span className="whitespace-nowrap">{a.text}</span>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div ref={rootRef} className={cx('relative flex flex-col overflow-hidden', className)} style={style} onKeyDown={onKeyDown}>
      {group(leftActions, 'left')}
      {group(rightActions, 'right')}
      <div
        data-swipe-content=""
        className={cx(
          'relative z-[1] min-h-0 flex-1 touch-pan-y bg-surface select-none dark:bg-surface-dark',
          !dragging && 'transition-transform duration-300 ease-[cubic-bezier(0.2,0.9,0.3,1.2)] motion-reduce:transition-none',
          leaving && 'duration-200 ease-in'
        )}
        style={{ transform: `translate3d(${x}px, 0, 0)` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={(e) => {
          if (swallowClick.current) {
            e.preventDefault();
            e.stopPropagation();
          } else if (x !== 0 && !leaving) {
            // a tap on an open row closes it instead of opening the row
            e.preventDefault();
            e.stopPropagation();
            close();
          }
        }}
        onDragStart={(e) => e.preventDefault()}
      >
        {children}
      </div>
    </div>
  );
}
