import { useEffect, useRef } from 'react';
import { CircleAlert, CircleCheck, Clock } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { formatDuration, fullTime } from '@klaveriuzent/essential-ui-core/time.js';
import { useNow } from '../../lib/useNow.js';
import Tag from '../Tag/Tag.jsx';
import { slaState } from '@klaveriuzent/essential-ui-core/SlaBadge/sla.js';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert, CircleCheck, Clock };

const DEFAULT_LOCALE = {
  left: (d) => `${d} left`,
  overdue: (d) => `Overdue ${d}`,
  doneEarly: (d) => `Done ${d} early`,
  doneOnTime: 'Done on time',
  doneLate: (d) => `Done ${d} late`,
  due: 'Due',
  units: { d: 'd', h: 'h', m: 'm', s: 's' },
  lang: 'en',
};

const TAG_COLOR = { ok: 'processing', warn: 'warning', over: 'error', done: 'success', late: 'error' };
const FG = { ok: 'var(--fg-primary)', warn: 'var(--fg-warning)', over: 'var(--fg-danger)', done: 'var(--fg-success)', late: 'var(--fg-danger)' };
const BAR = { ok: 'bg-primary', warn: 'bg-warning', over: 'bg-danger', done: 'bg-success', late: 'bg-danger' };
const THEME = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];

/**
 * Time left until a deadline (service level), as a tag, colored text, or a bar of the time used. It counts down by
 * itself and turns yellow when the deadline is near and red when it has passed; with doneAt it shows how the work
 * finished (early / late) and stops counting.
 *
 * @param {Date|string|number} deadline
 * @param {Date|string|number} start        when the clock started (needed for the bar and for warnAt)
 * @param {number} warnAt                   share of the time used that counts as near (default 0.75)
 * @param {number} warnBefore               or: ms before the deadline that count as near (wins over warnAt)
 * @param {Date|string|number} doneAt       the work finished: shows early / late and stops
 * @param {'tag'|'text'|'bar'} variant      default tag
 * @param {(state: {remaining, elapsed, tone}) => ReactNode} format   own text
 * @param {{ [tone]: { label?, color?, icon? } }} statusMap   per tone ('ok' | 'warn' | 'over' | 'done' | 'late'):
 *        label: text, or (duration, state) => text; color: theme color or CSS color; icon: own icon
 * @param {() => void} onExpire             once, when the deadline passes while shown
 * @param {object} locale                   texts: left(d), overdue(d), doneEarly(d), doneOnTime, doneLate(d), due, units, lang
 * @param {object} classNames / styles      class / style per part: root, tag, icon, label, time, track, bar
 *                                          (parts carry data-slot="sla-badge-<part>")
 * Defaults for every SlaBadge can come from <ConfigProvider components={{ SlaBadge: {...} }}>.
 */
export default function SlaBadge(props) {
  const {
    deadline,
    start,
    warnAt,
    warnBefore,
    doneAt,
    variant = 'tag',
    format,
    statusMap,
    onExpire,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest
  } = useComponentProps('SlaBadge', props);
  const slot = slots('sla-badge', { className, style, classNames, styles });
  const { CircleAlert, CircleCheck, Clock } = useIcons(ICONS);
  const locale = useComponentLocale('SlaBadge', DEFAULT_LOCALE, localeProp);
  // tick every second in the last hour, otherwise every 30 seconds; no ticking once done
  const peek = slaState({ deadline, start, warnAt, warnBefore, doneAt });
  const now = useNow(Math.abs(peek.remaining) < 36e5 ? 1000 : 30000, !doneAt);
  const state = slaState({ deadline, start, now, warnAt, warnBefore, doneAt });
  const { remaining, elapsed, tone } = state;

  const expired = useRef(remaining < 0);
  useEffect(() => {
    if (doneAt) return;
    if (remaining < 0 && !expired.current) onExpire?.();
    expired.current = remaining < 0;
  }, [remaining < 0, doneAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const d = formatDuration(remaining, locale.units);
  const own = statusMap?.[tone];
  const text = format
    ? format(state)
    : own?.label != null
      ? typeof own.label === 'function'
        ? own.label(d, state)
        : own.label
      : tone === 'done'
        ? remaining < 6e4
          ? locale.doneOnTime
          : locale.doneEarly(d)
        : tone === 'late'
          ? locale.doneLate(d)
          : tone === 'over'
            ? locale.overdue(d)
            : locale.left(d);
  const iconNode = own?.icon ?? (tone === 'done' ? <CircleCheck /> : tone === 'over' || tone === 'late' ? <CircleAlert /> : <Clock />);
  const icon = iconNode ? <span {...slot('icon', 'inline-flex shrink-0')}>{iconNode}</span> : null;
  // own color: a theme name or any CSS color
  const fg = own?.color ? (THEME.includes(own.color) ? `var(--fg-${own.color})` : own.color) : FG[tone];
  const label = <span {...slot('label')}>{text}</span>;
  const title = `${locale.due}: ${fullTime(deadline, locale.lang)}`;

  if (variant === 'text') {
    return (
      <span title={title} {...rest} {...slot('root', 'inline-flex items-center gap-1 text-sm font-medium whitespace-nowrap tabular-nums [&_svg]:size-3.5', { color: fg })}>
        {icon}
        {label}
      </span>
    );
  }

  if (variant === 'bar') {
    const used = elapsed == null ? (remaining < 0 ? 1 : 0) : Math.min(1, elapsed);
    const barColor = own?.color ? { background: THEME.includes(own.color) ? `var(--color-${own.color})` : own.color } : {};
    return (
      <div title={title} {...rest} {...slot('root', 'min-w-40')}>
        <div className="mb-1 flex items-center justify-between gap-3 text-xs">
          <span className="inline-flex items-center gap-1 font-medium tabular-nums [&_svg]:size-3.5" style={{ color: fg }}>
            {icon}
            {label}
          </span>
          <span {...slot('time', 'text-ink/65 tabular-nums dark:text-ink-dark/65')}>{fullTime(deadline, locale.lang)}</span>
        </div>
        <div
          {...slot('track', 'h-1.5 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10')}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(used * 100)}
          aria-label={typeof text === 'string' ? text : undefined}
        >
          <div {...slot('bar', cx('h-full rounded-full transition-[width] duration-500', BAR[tone]), { width: `${used * 100}%`, ...barColor })} />
        </div>
      </div>
    );
  }

  return (
    <span title={title} {...rest} {...slot('root', 'inline-flex tabular-nums')}>
      <Tag color={own?.color ?? TAG_COLOR[tone]} icon={icon} className={slot.cls('tag')} style={slot.sty('tag')}>
        {label}
      </Tag>
    </span>
  );
}
