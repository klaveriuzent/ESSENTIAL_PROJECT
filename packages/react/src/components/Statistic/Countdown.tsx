import { useEffect, useRef, useState } from 'react';
import { formatCountdown, toDate } from '@klaveriuzent/essential-ui-core/time.js';
import { useNow } from '../../lib/useNow.ts';
import type { ComponentType } from 'react';
import type { StatisticCountdownProps, StatisticProps } from './Statistic.tsx';

/**
 * Statistic.Countdown: a Statistic counting down to `value` (a deadline).
 *
 * @param {Date|string|number} value     the deadline
 * @param {string} format                 D, H/HH, m/mm, s/ss, SSS and [text]; default 'HH:mm:ss'
 * @param {() => void} onFinish           once, when it reaches zero
 * @param {(remaining: number) => void} onChange   on every tick, with the ms left
 * Other props (title, prefix, suffix, valueStyle, variant, icon, color, loading, ...) go to Statistic.
 */
export default function Countdown({ Statistic, value, format = 'HH:mm:ss', onFinish, onChange, ...rest }: StatisticCountdownProps & { Statistic: ComponentType<StatisticProps> }) {
  const end = toDate(value).getTime();
  const fast = /S/.test(format);
  const [stopped, setStopped] = useState(false);
  const now = useNow(fast ? 33 : 1000, !stopped);
  const remaining = Math.max(0, end - now);
  useEffect(() => {
    setStopped(remaining === 0);
  }, [remaining === 0]); // eslint-disable-line react-hooks/exhaustive-deps

  const finished = useRef(remaining === 0);
  useEffect(() => {
    onChange?.(remaining);
    if (remaining === 0 && !finished.current) onFinish?.();
    finished.current = remaining === 0;
  }, [remaining]); // eslint-disable-line react-hooks/exhaustive-deps

  return <Statistic {...rest} value={remaining} formatter={() => formatCountdown(remaining, format)} />;
}
