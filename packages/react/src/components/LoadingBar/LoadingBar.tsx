import { useEffect, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { START, trickle } from '@klaveriuzent/essential-ui-core/LoadingBar/loadingBar.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { HTMLAttributes } from 'react';

/** Parts of a LoadingBar (classNames / styles keys; data-slot="loading-bar-<part>"). */
export type LoadingBarPart = 'root' | 'bar' | 'glow';

export interface LoadingBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'color' | 'className' | 'style'>, PartProps<LoadingBarPart> {
  /** Whether something is loading. @default false */
  loading?: boolean;
  /** true: top of the window, above the header. false: top of the nearest parent with the relative class. @default true */
  fixed?: boolean;
  /** Line thickness (px). @default 3 */
  height?: number;
  /** Line color. @default 'var(--color-primary)' */
  color?: string;
  /** Wait (ms) before showing, so very quick loads don't flash. @default 0 */
  delay?: number;
  /** Name for screen readers. @default 'Loading' */
  'aria-label'?: string;
}

const DONE_MS = 450; // fill to 100%, then fade out, before the bar unmounts

/**
 * Thin progress line along the top of the page (or of a container) while something loads, e.g. a
 * page's data after navigation or a reload. It creeps forward while `loading` is true, then fills
 * up and fades out. Pair it with Skeleton in the content area. 
 *
 * @param {boolean} loading
 * @param {boolean} fixed       true: top of the window, above the header. false: top of the nearest
 *                              positioned parent (give that parent `relative`)
 * @param {number} height       line thickness in px, default 3
 * @param {string} color        default the primary color
 * @param {number} delay        ms to wait before showing, so very quick loads don't flash the bar
 * @param {string} aria-label   default 'Loading'
 * @param {object} classNames / styles   class / style per part: root, bar, glow
 *                                       (parts carry data-slot="loading-bar-<part>")
 * Defaults for every LoadingBar can come from <ConfigProvider components={{ LoadingBar: {...} }}>.
 */
export default function LoadingBar(props: LoadingBarProps) {
  const {
    loading = false,
    fixed = true,
    height = 3,
    color = 'var(--color-primary)',
    delay = 0,
    className,
    style,
    classNames,
    styles,
    'aria-label': ariaLabel = 'Loading',
    ...rest // id, data-* reach the root element
  } = useComponentProps('LoadingBar', props);
  const slot = slots('loading-bar', { className, style, classNames, styles });
  const [phase, setPhase] = useState<'idle' | 'running' | 'done'>('idle'); // idle | running | done
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    if (!loading) {
      setPhase((p) => (p === 'running' ? 'done' : p));
      return undefined;
    }
    let tick: ReturnType<typeof setInterval> | undefined;
    const begin = () => {
      setPhase('running');
      setPercent(START);
      tick = setInterval(() => setPercent(trickle), 300);
    };
    const wait = delay > 0 ? setTimeout(begin, delay) : (begin(), undefined);
    return () => {
      clearTimeout(wait);
      clearInterval(tick);
    };
  }, [loading, delay]);

  useEffect(() => {
    if (phase !== 'done') return undefined;
    setPercent(100);
    const t = setTimeout(() => {
      setPhase('idle');
      setPercent(0);
    }, DONE_MS);
    return () => clearTimeout(t);
  }, [phase]);

  if (phase === 'idle') return null;
  const done = phase === 'done';

  return (
    <div
      role="progressbar"
      aria-label={ariaLabel}
      aria-busy={!done}
      {...rest}
      {...slot('root', cx('pointer-events-none inset-x-0 top-0 z-[1100]', fixed ? 'fixed' : 'absolute'), { height })}
    >
      <div
        {...slot('bar', 'relative h-full', {
          width: `${percent}%`,
          background: color,
          opacity: done ? 0 : 1,
          // fill quickly; when done, fade only after the bar has reached the end
          transition: done ? 'width 200ms ease-out, opacity 250ms ease 200ms' : 'width 300ms ease-out',
        })}
      >
        {/* soft glow at the leading edge */}
        <span {...slot('glow', 'absolute inset-y-0 right-0 w-24', { boxShadow: `0 0 10px ${color}, 0 0 5px ${color}` })} />
      </div>
    </div>
  );
}
