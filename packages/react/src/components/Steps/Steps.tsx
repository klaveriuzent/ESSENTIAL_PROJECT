import { useLayoutEffect, useRef, useState } from 'react';
import { Check, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps, SlotProps } from '../ConfigProvider/componentProps.ts';
import type { CSSProperties, HTMLAttributes, Key, ReactNode, RefObject } from 'react';

/** Parts of Steps (classNames / styles keys; data-slot="steps-<part>"). */
export type StepsPart = 'root' | 'item' | 'icon' | 'title' | 'subtitle' | 'description' | 'connector' | 'bar' | 'bar-fill' | 'label';

/** Status of a step. */
export type StepStatus = 'wait' | 'process' | 'finish' | 'error';

/** One step of Steps. */
export interface StepItem {
  /** React key; the index when left out */
  key?: Key;
  /** Title */
  title?: ReactNode;
  /** Small note after the title */
  subTitle?: ReactNode;
  /** Description under the title */
  description?: ReactNode;
  /** Force the status of this step */
  status?: StepStatus;
  /** Replaces the numbered circle */
  icon?: ReactNode;
  /** Not clickable. @default false */
  disabled?: boolean;
  /** Extra class for this step only */
  className?: string;
  /** Extra style for this step only */
  style?: CSSProperties;
}

/** What a progressDot function gets besides the dot. */
export interface StepsDotInfo {
  index: number;
  status: StepStatus;
  title: ReactNode;
  description: ReactNode;
}

export interface StepsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'className' | 'style' | 'children'>, PartProps<StepsPart> {
  /** Step list. @default [] */
  items?: StepItem[];
  /** Step in progress (0-based). @default 0 */
  current?: number;
  /** Status of the current step. @default 'process' */
  status?: StepStatus;
  /** Makes the steps clickable */
  onChange?: (current: number) => void;
  /** Layout direction. @default 'horizontal' */
  direction?: 'horizontal' | 'vertical';
  /** Text beside or under the icons. @default 'horizontal' */
  labelPlacement?: 'horizontal' | 'vertical';
  /** Size. @default 'default' */
  size?: 'default' | 'small';
  /** Dots instead of numbers. A function draws each dot itself: (dot, { index, status, title, description }). @default false */
  progressDot?: boolean | ((dot: ReactNode, info: StepsDotInfo) => ReactNode);
  /** bar: each step is a segment of a progress bar with a "Step N" caption (horizontal only); numbered: numbered circles joined by lines ('default' is an older name for numbered). @default 'bar'; 'numbered' when vertical, narrow, or progressDot */
  type?: 'bar' | 'numbered' | 'default';
  /** Caption above each title in the bar type. @default (n) => `Step ${n}` */
  stepLabel?: (n: number) => ReactNode;
  /** Starting number - 1. @default 0 */
  initial?: number;
  /** Turns vertical below 532px wide. @default true */
  responsive?: boolean;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, X };

/** Becomes true when the element is narrower than `px` (horizontal steps turn vertical below 532px). */
function useNarrow(ref: RefObject<HTMLElement | null>, px: number, enabled: boolean): boolean {
  const [narrow, setNarrow] = useState(false);
  useLayoutEffect(() => {
    if (!enabled || !ref.current) return;
    const ro = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < px));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref, px, enabled]);
  return enabled && narrow;
}

const CIRCLE: Record<StepStatus, string> = {
  finish: 'border-primary bg-surface text-primary dark:text-primary-light dark:bg-surface-dark',
  process: 'border-primary bg-primary text-white',
  wait: 'border-line bg-surface text-ink/65 dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark/65',
  error: 'border-danger bg-surface text-danger dark:text-danger-light dark:bg-surface-dark',
};
const TITLE: Record<StepStatus, string> = {
  finish: 'text-ink dark:text-ink-dark',
  process: 'font-medium text-ink dark:text-ink-dark',
  wait: 'text-ink/65 dark:text-ink-dark/65',
  error: 'text-danger dark:text-danger-light',
};

function StepIcon({ status, index, icon, small, dot }: { status: StepStatus; index: number; icon?: ReactNode; small: boolean; dot: boolean }) {
  const { Check, X } = useIcons(ICONS);
  if (dot) {
    return (
      <span
        className={cx(
          'block rounded-full',
          status === 'process' ? 'size-2.5' : 'size-2',
          status === 'error' ? 'bg-danger' : status === 'wait' ? 'bg-black/20 dark:bg-white/25' : 'bg-primary'
        )}
      />
    );
  }
  if (icon) {
    return (
      <span className={cx('flex items-center justify-center', small ? 'size-6 [:where(&)_svg]:size-5' : 'size-8 [:where(&)_svg]:size-6', status === 'wait' ? 'text-ink/65 dark:text-ink-dark/65' : status === 'error' ? 'text-danger dark:text-danger-light' : 'text-primary dark:text-primary-light')}>
        {icon}
      </span>
    );
  }
  return (
    <span className={cx('flex items-center justify-center rounded-full border transition-colors', small ? 'size-6 text-xs' : 'size-8 text-sm', CIRCLE[status])}>
      {status === 'finish' ? <Check className={small ? 'size-3.5' : 'size-4'} /> : status === 'error' ? <X className={small ? 'size-3.5' : 'size-4'} /> : index + 1}
    </span>
  );
}

/**
 * Progress through a sequence of steps.
 *
 * @param {{title, description?, subTitle?, status?, icon?, disabled?, className?, style?}[]} items
 * @param {number} current                      index of the current step (0-based)
 * @param {'wait'|'process'|'finish'|'error'} status   status of the current step
 * @param {'horizontal'|'vertical'} direction
 * @param {'horizontal'|'vertical'} labelPlacement     labels beside or below the icons (horizontal only)
 * @param {'default'|'small'} size
 * @param {boolean|(dot, info) => ReactNode} progressDot   dots instead of numbered circles; a function draws
 *                                              each dot: (dot, { index, status, title, description })
 * @param {'bar'|'numbered'} type               bar (default when horizontal): each step is a segment of one
 *                                              progress bar with a small "Step N" caption and the title below
 *                                              it; the current step is half filled. numbered = numbered circles
 *                                              joined by lines (default when vertical, narrow or progressDot)
 * @param {(n) => ReactNode} stepLabel          bar: caption above each title, default n => `Step ${n}`
 * @param {(current) => void} onChange          makes steps clickable
 * @param {number} initial                      number shown on the first step - 1
 * @param {boolean} responsive                  switch to vertical when narrower than 532px
 * @param {object} classNames / styles          class / style per part: root, item, icon, title, subtitle,
 *                                              description, connector, bar, bar-fill, label
 *                                              (parts carry data-slot="steps-<part>")
 * Defaults can come from <ConfigProvider components={{ Steps: {...} }}>.
 */
export default function Steps(props: StepsProps) {
  const {
    items = [],
    current = 0,
    status = 'process',
    direction = 'horizontal',
    labelPlacement = 'horizontal',
    size = 'default',
    progressDot = false,
    type: typeProp,
    stepLabel = (n: number) => `Step ${n}`,
    onChange,
    initial = 0,
    responsive = true,
    className,
    style,
    classNames,
    styles,
    ...rest
  } = useComponentProps('Steps', props);
  const slot = slots('steps', { className, style, classNames, styles });
  const ref = useRef<HTMLDivElement>(null);
  const narrow = useNarrow(ref, 532, responsive && direction === 'horizontal');
  const vertical = direction === 'vertical' || narrow;
  const below = !vertical && (labelPlacement === 'vertical' || progressDot);
  const small = size === 'small';
  const iconBox = progressDot ? (small ? 'size-6' : 'size-8') : small ? 'size-6' : 'size-8';

  const statusOf = (item: StepItem, i: number): StepStatus => item.status ?? (i < current ? 'finish' : i === current ? status : 'wait');
  const line = (done: boolean) => (done ? 'bg-primary' : 'bg-line dark:bg-line-dark');
  // the step's own className / style go on its item element
  const itemSlot = (item: StepItem, base: string): SlotProps => {
    const p = slot('item', cx(base, item.className));
    if (item.style) p.style = { ...p.style, ...item.style };
    return p;
  };

  // the bar look is horizontal only: vertical, narrow and dot steps use the numbered look
  const type = typeProp === 'default' ? 'numbered' : (typeProp ?? (vertical || progressDot ? 'numbered' : 'bar'));

  if (type === 'bar') {
    return (
      <div ref={ref} role="list" {...rest} {...slot('root', 'flex gap-2')}>
        {items.map((item, i) => {
          const st = statusOf(item, i);
          const clickable = onChange && !item.disabled && i !== current;
          const Tag = clickable ? 'button' : 'div';
          // track + fill: done = full, current = half, error = full red, waiting = empty
          const fill = st === 'finish' ? 'w-full bg-primary' : st === 'process' ? 'w-1/2 bg-primary' : st === 'error' ? 'w-full bg-danger' : 'w-0';
          return (
            <div key={item.key ?? i} role="listitem" aria-current={i === current ? 'step' : undefined} {...itemSlot(item, 'min-w-0 flex-1')}>
              <Tag
                {...(clickable ? { type: 'button', onClick: () => onChange(i) } : {})}
                aria-disabled={item.disabled || undefined}
                className={cx(
                  'block w-full text-left',
                  clickable && 'cursor-pointer rounded-md outline-none transition-opacity hover:opacity-75 focus-visible:ring-2 focus-visible:ring-primary/30',
                  item.disabled && 'cursor-not-allowed opacity-50'
                )}
              >
                <span {...slot('bar', cx('block overflow-hidden rounded-full', small ? 'h-1' : 'h-1.5', st === 'error' ? 'bg-danger/20' : st === 'wait' ? 'bg-line dark:bg-line-dark' : 'bg-primary/20'))}>
                  <span {...slot('bar-fill', cx('block h-full rounded-full transition-[width] duration-300', fill))} />
                </span>
                <span {...slot('label', cx('mt-2 block text-xs font-medium tracking-wide uppercase', st === 'error' ? 'text-danger dark:text-danger-light' : st === 'wait' ? 'text-ink/65 dark:text-ink-dark/65' : 'text-primary dark:text-primary-light'))}>
                  {stepLabel(i + 1 + initial)}
                </span>
                <span {...slot('title', cx('block truncate', small ? 'text-sm' : 'text-base', TITLE[st]))}>{item.title}</span>
                {item.description && (
                  <span {...slot('description', cx('block text-sm', st === 'error' ? 'text-danger dark:text-danger-light' : 'text-ink/65 dark:text-ink-dark/65'))}>{item.description}</span>
                )}
              </Tag>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div ref={ref} role="list" {...rest} {...slot('root', cx('flex', vertical ? 'flex-col' : 'items-start'))}>
      {items.map((item, i) => {
        const st = statusOf(item, i);
        const last = i === items.length - 1;
        const doneLine = statusOf(item, i) === 'finish';
        const clickable = onChange && !item.disabled && i !== current;
        const Tag = clickable ? 'button' : 'div';
        let mark: ReactNode = <StepIcon status={st} index={i + initial} icon={item.icon} small={small} dot={!!progressDot} />;
        if (typeof progressDot === 'function') mark = progressDot(mark, { index: i, status: st, title: item.title, description: item.description });
        const icon = <span {...slot('icon', cx('flex shrink-0 items-center justify-center', iconBox))}>{mark}</span>;
        const title = (
          <span {...slot('title', cx(small ? 'text-sm leading-6' : 'text-base leading-8', TITLE[st]))}>
            {item.title}
            {item.subTitle && <span {...slot('subtitle', 'ml-2 text-sm font-normal text-ink/65 dark:text-ink-dark/65')}>{item.subTitle}</span>}
          </span>
        );
        const description = item.description && (
          <span {...slot('description', cx('block text-sm', st === 'error' ? 'text-danger dark:text-danger-light' : 'text-ink/65 dark:text-ink-dark/65', below && 'mt-0.5'))}>
            {item.description}
          </span>
        );

        const body = vertical ? (
          // vertical: icon column with a line down to the next step
          <span className="flex gap-3 text-left">
            <span className="flex flex-col items-center">
              {icon}
              {!last && <span {...slot('connector', cx('my-1 min-h-6 w-px flex-1', line(doneLine)))} />}
            </span>
            <span className={cx('min-w-0', !last && 'pb-5')}>
              {title}
              {description}
            </span>
          </span>
        ) : below ? (
          // labels below the icons: line between icons, text centered underneath
          <span className="flex flex-col items-center text-center">
            <span className="relative flex w-full items-center justify-center">
              {i > 0 && <span {...slot('connector', cx('absolute top-1/2 right-1/2 left-0 mr-5 h-px', line(statusOf(items[i - 1], i - 1) === 'finish')))} />}
              {icon}
              {!last && <span {...slot('connector', cx('absolute top-1/2 right-0 left-1/2 ml-5 h-px', line(doneLine)))} />}
            </span>
            <span className="mt-2 px-2">
              {title}
              {description}
            </span>
          </span>
        ) : (
          // default: icon, title, then a line filling the rest of the row
          <span className="flex items-start gap-2 text-left">
            {icon}
            <span className="min-w-0 flex-1">
              <span className="flex items-start gap-3">
                <span className="min-w-0 break-words">{title}</span>
                {!last && <span {...slot('connector', cx('h-px min-w-6 flex-1', small ? 'mt-3' : 'mt-4', line(doneLine)))} />}
              </span>
              {description}
            </span>
          </span>
        );

        return (
          <div
            key={item.key ?? i}
            role="listitem"
            aria-current={i === current ? 'step' : undefined}
            {...itemSlot(item, cx(vertical ? '' : below ? 'min-w-0 flex-1' : cx('min-w-0', last ? 'flex-initial' : 'flex-1', !last && 'mr-3')))}
          >
            <Tag
              {...(clickable ? { type: 'button', onClick: () => onChange(i) } : {})}
              aria-disabled={item.disabled || undefined}
              className={cx(
                'block w-full',
                clickable && 'cursor-pointer rounded-md outline-none transition-opacity hover:opacity-75 focus-visible:ring-2 focus-visible:ring-primary/30',
                item.disabled && 'cursor-not-allowed opacity-50'
              )}
            >
              {body}
            </Tag>
          </div>
        );
      })}
    </div>
  );
}
