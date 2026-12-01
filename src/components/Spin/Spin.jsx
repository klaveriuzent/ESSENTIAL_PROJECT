import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { DISPLAY, cx, unless } from '../../lib/cx.js';

const SIZES = {
  small: { box: 'size-3.5', dot: 'size-1.5', text: 'text-xs' },
  default: { box: 'size-5', dot: 'size-2', text: 'text-sm' },
  large: { box: 'size-8', dot: 'size-3.5', text: 'text-base' },
};

/** Four dots turning in a square, each with its own opacity. */
function Dots({ size }) {
  const s = SIZES[size] ?? SIZES.default;
  return (
    <span className={cx('relative inline-block animate-spin [animation-duration:1.2s]', s.box)} aria-hidden="true">
      {['top-0 left-0 opacity-100', 'top-0 right-0 opacity-75', 'right-0 bottom-0 opacity-50', 'bottom-0 left-0 opacity-30'].map((pos) => (
        <span key={pos} className={cx('absolute rounded-full bg-current', s.dot, pos)} />
      ))}
    </span>
  );
}

/** true after `delay` ms of spinning, so quick loads never flash the spinner. */
function useDelayed(spinning, delay) {
  const [shown, setShown] = useState(spinning && !(delay > 0));
  useEffect(() => {
    if (!spinning) return setShown(false);
    if (!(delay > 0)) return setShown(true);
    const t = setTimeout(() => setShown(true), delay);
    return () => clearTimeout(t);
  }, [spinning, delay]);
  return shown;
}

/**
 * Loading indicator. Wrap content to cover it while it loads.
 *
 * @param {boolean} spinning              default true
 * @param {'small'|'default'|'large'} size
 * @param {React.ReactNode} tip           text below the indicator (shown when nested or fullscreen)
 * @param {number} delay                  ms to wait before showing, avoids flicker on fast loads
 * @param {React.ReactNode} indicator     custom indicator, e.g. <Loader2 className="animate-spin" />
 * @param {boolean} fullscreen            dark overlay over the whole page
 * @param {React.ReactNode} children      content to cover while spinning
 */
export default function Spin({ spinning = true, size = 'default', tip, delay, indicator, fullscreen = false, className, children }) {
  const shown = useDelayed(spinning, delay);
  const s = SIZES[size] ?? SIZES.default;
  const icon = indicator ? <span className={cx('inline-flex', s.box, '[&_svg]:size-full')}>{indicator}</span> : <Dots size={size} />;
  const label = typeof tip === 'string' ? tip : 'Loading';

  const spinner = (light) => (
    <div role="status" aria-label={label} className={cx('flex flex-col items-center gap-2', light ? 'text-white' : 'text-primary')}>
      {icon}
      {tip && <div className={cx(s.text, light ? 'text-white' : 'text-primary')}>{tip}</div>}
    </div>
  );

  if (fullscreen) {
    if (!shown || typeof document === 'undefined') return null;
    // portaled: a transformed / blurred ancestor would otherwise clip "fixed" to itself
    return createPortal(
      <div className={cx('fixed inset-0 z-[1000] flex items-center justify-center bg-black/45 transition-opacity duration-200 starting:opacity-0', className)}>
        {spinner(true)}
      </div>,
      document.body
    );
  }

  if (children === undefined) {
    if (!shown) return null;
    return <div className={cx(unless(className, 'inline-flex', DISPLAY), className)}>{spinner(false)}</div>;
  }

  return (
    <div className={cx('relative isolate', className)} aria-busy={shown}>
      {shown && (
        <div className="absolute inset-0 z-[4] flex max-h-[400px] items-center justify-center">{spinner(false)}</div>
      )}
      <div className={cx('transition-opacity duration-300', shown && 'pointer-events-none opacity-40 blur-[1px] select-none')}>{children}</div>
    </div>
  );
}
