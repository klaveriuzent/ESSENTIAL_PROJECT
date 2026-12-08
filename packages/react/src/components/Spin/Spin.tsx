import { useEffect, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps, Slot } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, ReactNode } from 'react';

/** Size of a Spin. */
export type SpinSize = 'small' | 'default' | 'large';

/** Parts of a Spin (classNames / styles keys; data-slot="spin-<part>"). */
export type SpinPart = 'root' | 'indicator' | 'tip' | 'mask' | 'container';

export interface SpinProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>, PartProps<SpinPart> {
  /** Whether it is loading. @default true */
  spinning?: boolean;
  /** Size. @default 'default' */
  size?: SpinSize;
  /** Text below the indicator (when wrapping content or fullscreen) */
  tip?: ReactNode;
  /** Delay before showing (ms) to avoid flicker */
  delay?: number;
  /** Custom indicator */
  indicator?: ReactNode;
  /** Dark overlay over the whole page. @default false */
  fullscreen?: boolean;
  /** Content covered while loading */
  children?: ReactNode;
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'Spin'>;
}

const SIZES: Record<SpinSize, { box: string; text: string }> = {
  small: { box: 'size-4', text: 'text-xs' },
  default: { box: 'size-6', text: 'text-sm' },
  large: { box: 'size-10', text: 'text-base' },
};

/** A faint ring with a quarter arc turning on it. `slot` gives its data-slot / class / style. */
function Ring({ size, slot }: { size: SpinSize; slot: Slot<SpinPart> }) {
  const s = SIZES[size] ?? SIZES.default;
  return (
    <svg viewBox="0 0 24 24" fill="none" {...slot('indicator', cx('animate-spin [animation-duration:0.8s]', s.box))} aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeOpacity="0.18" strokeWidth="3" />
      <path d="M21.5 12A9.5 9.5 0 0 0 12 2.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** true after `delay` ms of spinning, so quick loads never flash the spinner. */
function useDelayed(spinning: boolean, delay: number | undefined): boolean {
  const [shown, setShown] = useState(spinning && !((delay ?? 0) > 0));
  useEffect(() => {
    if (!spinning) return setShown(false);
    if (!((delay ?? 0) > 0)) return setShown(true);
    const t = setTimeout(() => setShown(true), delay);
    return () => clearTimeout(t);
  }, [spinning, delay]);
  return shown;
}

const DEFAULT_LOCALE = { loading: 'Loading' };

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
 * @param {object} classNames / styles     class / style per part: root, indicator, tip, mask (the layer over
 *                                         wrapped content), container (the wrapped content)
 *                                         (parts carry data-slot="spin-<part>")
 * Defaults for every Spin can come from <ConfigProvider components={{ Spin: {...} }}>.
 */
export default function Spin(props: SpinProps) {
  const {
    locale: localeProp,
    spinning = true,
    size = 'default',
    tip,
    delay,
    indicator,
    fullscreen = false,
    className,
    style,
    classNames,
    styles,
    children,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Spin', props);
  const slot = slots('spin', { className, style, classNames, styles });
  const locale = useComponentLocale('Spin', DEFAULT_LOCALE, localeProp);
  const shown = useDelayed(spinning, delay);
  const s = SIZES[size] ?? SIZES.default;
  const icon = indicator ? <span {...slot('indicator', cx('inline-flex', s.box, '[&_svg]:size-full'))}>{indicator}</span> : <Ring size={size} slot={slot} />;
  const label = typeof tip === 'string' ? tip : locale.loading;

  const spinner = (light: boolean) => (
    <div role="status" aria-label={label} className={cx('flex flex-col items-center gap-2', light ? 'text-white' : 'text-primary dark:text-primary-light')}>
      {icon}
      {tip && <div {...slot('tip', cx(s.text, light ? 'text-white' : 'text-primary dark:text-primary-light'))}>{tip}</div>}
    </div>
  );

  if (fullscreen) {
    if (!shown || typeof document === 'undefined') return null;
    // portaled: a transformed / blurred ancestor would otherwise clip "fixed" to itself
    return createPortal(
      <div {...rest} {...slot('root', 'fixed inset-0 z-[1000] flex items-center justify-center bg-black/45 transition-opacity duration-200 starting:opacity-0')}>
        {spinner(true)}
      </div>,
      document.body
    );
  }

  if (children === undefined) {
    if (!shown) return null;
    return (
      <div {...rest} {...slot('root', 'inline-flex')}>
        {spinner(false)}
      </div>
    );
  }

  return (
    <div aria-busy={shown} {...rest} {...slot('root', 'relative isolate')}>
      {shown && <div {...slot('mask', 'absolute inset-0 z-[4] flex max-h-[400px] items-center justify-center')}>{spinner(false)}</div>}
      <div {...slot('container', cx('transition-opacity duration-300', shown && 'pointer-events-none opacity-40 blur-[1px] select-none'))}>{children}</div>
    </div>
  );
}
