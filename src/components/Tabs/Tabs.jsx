import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Plus, X } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { useControlled } from '../Form/context.js';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Plus, X };

const SIZES = {
  small: 'px-3 py-1.5 text-sm',
  middle: 'px-4 py-2.5 text-sm',
  large: 'px-4 py-3 text-base',
};
// pills / segmented: tighter, since the background (not a line) marks the active tab
const BOX_SIZES = {
  small: 'px-2.5 py-1 text-sm',
  middle: 'px-3 py-1.5 text-sm',
  large: 'px-4 py-2 text-base',
};

/**
 * Tabs.
 *
 * @param {{key, label, children, icon?, disabled?, closable?, className?, style?, classNames?, styles?}[]} items
 *        className / style: this tab's button; classNames / styles: { tab, panel } for this tab only
 * @param {string} activeKey                 controlled
 * @param {string} defaultActiveKey          first enabled tab by default
 * @param {(key) => void} onChange
 * @param {'pills'|'line'|'card'|'editable-card'|'segmented'} type   default pills.
 *        line = an underline bar under the active tab; pills = the active tab gets a soft rounded background, no bar line; segmented = the tabs sit in
 *        one grey track and the active one is a raised white button (good for status filters)
 * @param {'large'|'middle'|'small'} size
 * @param {'top'|'left'|'right'|'bottom'} tabPosition
 * @param {boolean} centered
 * @param {React.ReactNode|{left?, right?}} tabBarExtraContent
 * @param {(targetKey, action: 'add'|'remove') => void} onEdit   editable-card only
 * @param {boolean} hideAdd                  editable-card: hide the + button
 * @param {boolean} destroyOnHidden          unmount inactive panes (by default visited panes stay mounted)
 * @param {(item, { active, disabled }) => React.ReactNode} tabRender   content of a tab button in place of
 *                                           icon + label (the button itself, its keys and a11y stay)
 * @param {false|{ size?, align? }} indicator   line type: false hides the ink bar; size (px, or
 *                                           (fullSize) => px) and align ('start'|'center'|'end') shorten it
 * @param {string} className / style         on the outer element; id, aria-*, data-* too
 * @param {object} classNames / styles       class / style per part: root, nav (the whole tab bar), list
 *                                           (role="tablist"), item (the box around one tab and its ×),
 *                                           tab (the tab button), indicator (ink bar), extra, add, remove,
 *                                           panels (holder of the panels), panel. Parts carry
 *                                           data-slot="tabs-<part>"; the active tab and its box also carry
 *                                           data-active, so `aria-selected:` / `data-active:` classes style it.
 * Defaults for every Tabs can come from <ConfigProvider components={{ Tabs: {...} }}>.
 */
const DEFAULT_LOCALE = { close: (label) => `Close ${label}`, tab: 'tab', add: 'Add tab' };

export default function Tabs(props) {
  const {
  locale: localeProp,
  items = [],
  activeKey: activeKeyProp,
  defaultActiveKey,
  onChange,
  type = 'pills',
  size = 'middle',
  tabPosition = 'top',
  centered = false,
  tabBarExtraContent,
  onEdit,
  hideAdd = false,
  destroyOnHidden,
  destroyInactiveTabPane,
  tabRender,
  indicator,
  className,
  style,
  classNames,
  styles,
  ...rest // id, aria-*, data-* reach the outer element
  } = useComponentProps('Tabs', props);
  const slot = slots('tabs', { className, style, classNames, styles });
  const { Plus, X } = useIcons(ICONS);
  const locale = useComponentLocale('Tabs', DEFAULT_LOCALE, localeProp);
  const firstKey = items.find((i) => !i.disabled)?.key;
  const [current, setCurrent] = useControlled(activeKeyProp, defaultActiveKey ?? firstKey);
  const activeKey = items.some((i) => i.key === current) ? current : firstKey;
  const [visited, setVisited] = useState(() => new Set([activeKey]));
  const tabRefs = useRef({});
  const listRef = useRef(null);
  const [ink, setInk] = useState(null);
  const uid = useId(); // tab / panel ids unique per Tabs, so two Tabs with keys '1', '2' do not clash
  const tabId = (key) => `${uid}-tab-${key}`;
  const panelId = (key) => `${uid}-panel-${key}`;

  const vertical = tabPosition === 'left' || tabPosition === 'right';
  const card = type === 'card' || type === 'editable-card';
  const pills = type === 'pills';
  const segmented = type === 'segmented';
  // only the line type has an ink bar; card / pills / segmented mark the active tab themselves
  const noInk = card || pills || segmented;
  const destroy = destroyOnHidden ?? destroyInactiveTabPane;

  if (!visited.has(activeKey)) setVisited(new Set([...visited, activeKey]));

  const select = (key) => {
    if (key === activeKey) return;
    setCurrent(key);
    onChange?.(key);
  };

  // Line type: slide the ink bar under / next to the active tab.
  useLayoutEffect(() => {
    const el = tabRefs.current[activeKey];
    if (!el || noInk) return;
    measureInk();
    // Bring the active tab into view inside the tab strip only. scrollIntoView would also scroll
    // the page, making it jump to a Tabs further down when it mounts.
    const list = listRef.current;
    if (list) {
      const a = el.getBoundingClientRect();
      const b = list.getBoundingClientRect();
      if (vertical) {
        if (a.top < b.top) list.scrollTop -= b.top - a.top;
        else if (a.bottom > b.bottom) list.scrollTop += a.bottom - b.bottom;
      } else if (a.left < b.left) list.scrollLeft -= b.left - a.left;
      else if (a.right > b.right) list.scrollLeft += a.right - b.right;
    }
  }, [activeKey, vertical, noInk, items.length, size]); // eslint-disable-line react-hooks/exhaustive-deps -- measureInk reads the same values

  function measureInk() {
    const el = tabRefs.current[activeKey];
    const list = listRef.current;
    if (!el || !list || noInk) return;
    // Measured against the tab list (the ink bar's positioning parent), not offsetLeft/offsetTop:
    // each tab button sits in its own `relative` wrapper, so its offsets would always be ~0.
    const a = el.getBoundingClientRect();
    const b = list.getBoundingClientRect();
    setInk(
      vertical
        ? { top: a.top - b.top + list.scrollTop, height: el.offsetHeight }
        : { left: a.left - b.left + list.scrollLeft, width: el.offsetWidth }
    );
  }

  // The ink bar follows size changes too: a renamed label (language switch), a centered strip whose
  // width changes, or a Tabs that was mounted hidden (0 size) and became visible.
  useEffect(() => {
    const el = tabRefs.current[activeKey];
    if (!el || noInk || !listRef.current) return undefined;
    const ro = new ResizeObserver(() => measureInk());
    ro.observe(listRef.current);
    ro.observe(el);
    return () => ro.disconnect();
  }, [activeKey, vertical, noInk]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Closing the active tab moves to its neighbour (next, else previous) and reports it. */
  const remove = (key) => {
    if (key === activeKey) {
      const enabled = items.filter((i) => !i.disabled || i.key === key);
      const idx = enabled.findIndex((i) => i.key === key);
      const neighbour = enabled[idx + 1] ?? enabled[idx - 1];
      if (neighbour) select(neighbour.key);
    }
    onEdit?.(key, 'remove');
  };

  const onKeyDown = (e) => {
    const enabled = items.filter((i) => !i.disabled);
    const idx = enabled.findIndex((i) => i.key === activeKey);
    const next = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    let target;
    if (next) target = enabled[(idx + next + enabled.length) % enabled.length];
    else if (e.key === 'Home') target = enabled[0];
    else if (e.key === 'End') target = enabled.at(-1);
    if (!target) return;
    e.preventDefault();
    select(target.key);
    tabRefs.current[target.key]?.focus();
  };

  const extra = tabBarExtraContent && typeof tabBarExtraContent === 'object' && ('left' in tabBarExtraContent || 'right' in tabBarExtraContent)
    ? tabBarExtraContent
    : { right: tabBarExtraContent };

  // indicator { size, align }: a shorter ink bar, placed at the start / center / end of the tab
  let inkStyle = ink;
  if (ink && indicator && indicator.size != null) {
    const dim = vertical ? 'height' : 'width';
    const pos = vertical ? 'top' : 'left';
    const full = ink[dim];
    const len = Math.min(full, typeof indicator.size === 'function' ? indicator.size(full) : indicator.size);
    const off = indicator.align === 'start' ? 0 : indicator.align === 'end' ? full - len : (full - len) / 2;
    inkStyle = { [pos]: ink[pos] + off, [dim]: len };
  }

  // The bar's line is an inset shadow: it is painted under the tabs, so the active card tab simply covers it.
  const barLine = {
    top: 'shadow-[inset_0_-1px_0_var(--color-line)] dark:shadow-[inset_0_-1px_0_var(--color-line-dark)]',
    bottom: 'shadow-[inset_0_1px_0_var(--color-line)] dark:shadow-[inset_0_1px_0_var(--color-line-dark)]',
    left: 'shadow-[inset_-1px_0_0_var(--color-line)] dark:shadow-[inset_-1px_0_0_var(--color-line-dark)]',
    right: 'shadow-[inset_1px_0_0_var(--color-line)] dark:shadow-[inset_1px_0_0_var(--color-line-dark)]',
  }[tabPosition];
  // Card tabs draw every side except the one facing the panel.
  const cardSides = { top: 'border-t border-x', bottom: 'border-b border-x', left: 'border-l border-y', right: 'border-r border-y' }[tabPosition];

  const tabBar = (
    <div {...slot('nav', cx('flex shrink-0', vertical ? 'flex-col' : 'items-center', !pills && !segmented && barLine))}>
      {extra.left && <div {...slot('extra', cx('shrink-0', vertical ? 'pb-2' : 'pr-3'))}>{extra.left}</div>}
      <div
        ref={listRef}
        role="tablist"
        aria-orientation={vertical ? 'vertical' : 'horizontal'}
        onKeyDown={onKeyDown}
        {...slot(
          'list',
          cx(
            'relative isolate flex min-w-0',
            vertical ? 'flex-col overflow-y-auto' : cx(segmented ? 'max-w-full' : 'flex-1 self-stretch', 'overflow-x-auto [scrollbar-width:none]'),
            pills && 'gap-1',
            segmented && 'gap-0.5 rounded-lg bg-page p-1 dark:bg-white/5',
            // "safe" centering: when the tabs overflow they start at the left edge and stay scrollable
            centered && !vertical && 'justify-center-safe',
            card && !vertical && 'gap-0.5',
            card && vertical && 'gap-0.5'
          )
        )}
      >
        {items.map((item) => {
          const active = item.key === activeKey;
          const closable = type === 'editable-card' && item.closable !== false;
          return (
            <div
              key={item.key}
              data-active={active || undefined}
              {...slot(
                'item',
                cx(
                  'relative flex shrink-0 items-center',
                  card &&
                    cx(
                      'rounded-t-md border-line dark:border-line-dark',
                      // inactive tabs draw all four sides; the active one leaves its panel side open
                      active ? cardSides : 'border',
                      tabPosition === 'bottom' && 'rounded-t-none rounded-b-md',
                      tabPosition === 'left' && 'rounded-t-none rounded-l-md',
                      tabPosition === 'right' && 'rounded-t-none rounded-r-md',
                      active ? 'z-10 bg-surface dark:bg-surface-dark' : 'bg-page dark:bg-page-dark'
                    )
                )
              )}
            >
              <button
                ref={(el) => (tabRefs.current[item.key] = el)}
                type="button"
                role="tab"
                id={tabId(item.key)}
                aria-selected={active}
                aria-controls={panelId(item.key)}
                data-active={active || undefined}
                tabIndex={active ? 0 : -1}
                disabled={item.disabled}
                onClick={() => select(item.key)}
                data-slot="tabs-tab"
                className={tw(
                  slot.cls(
                    'tab',
                    cx(
                      'flex cursor-pointer items-center gap-2 whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:size-4',
                      pills || segmented ? cx(BOX_SIZES[size] ?? BOX_SIZES.middle, 'rounded-md') : (SIZES[size] ?? SIZES.middle),
                      closable && 'pr-1',
                      pills
                        ? active
                          ? 'bg-primary/10 font-medium text-primary-strong dark:text-primary-light dark:bg-primary/20'
                          : 'text-ink/70 hover:bg-black/5 hover:text-ink dark:text-ink-dark/70 dark:hover:bg-white/10 dark:hover:text-ink-dark'
                        : segmented
                          ? active
                            ? 'bg-surface font-medium text-ink shadow-sm ring-1 ring-black/5 dark:bg-surface-dark dark:text-ink-dark dark:ring-white/10'
                            : 'text-ink/65 hover:text-ink dark:text-ink-dark/65 dark:hover:text-ink-dark'
                          : active
                            ? 'text-primary dark:text-primary-light'
                            : 'text-ink/80 hover:text-primary dark:hover:text-primary-light dark:text-ink-dark/80'
                    )
                  ),
                  item.classNames?.tab,
                  item.className
                )}
                style={tabStyle(slot.sty('tab'), item.styles?.tab, item.style)}
              >
                {tabRender ? (
                  tabRender(item, { active, disabled: !!item.disabled })
                ) : (
                  <>
                    {item.icon}
                    {item.label}
                  </>
                )}
              </button>
              {closable && (
                <button
                  type="button"
                  aria-label={locale.close(typeof item.label === 'string' ? item.label : locale.tab)}
                  onClick={() => remove(item.key)}
                  {...slot(
                    'remove',
                    'mr-2 flex size-5 cursor-pointer items-center justify-center rounded text-ink/65 dark:text-ink-dark/65 hover:bg-black/5 hover:text-ink dark:hover:text-ink-dark dark:hover:bg-white/10'
                  )}
                >
                  <X className="size-3" />
                </button>
              )}
            </div>
          );
        })}
        {!noInk && indicator !== false && inkStyle && (
          <span
            aria-hidden="true"
            {...slot(
              'indicator',
              cx(
                'pointer-events-none absolute bg-primary transition-all duration-300',
                vertical ? cx('w-0.5', tabPosition === 'left' ? 'right-0' : 'left-0') : cx('h-0.5', tabPosition === 'bottom' ? 'top-0' : 'bottom-0')
              ),
              inkStyle
            )}
          />
        )}
      </div>
      {type === 'editable-card' && !hideAdd && (
        <button
          type="button"
          aria-label={locale.add}
          onClick={() => onEdit?.(undefined, 'add')}
          {...slot(
            'add',
            cx(
              'flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-line bg-page text-ink/65 dark:text-ink-dark/65 hover:text-primary dark:hover:text-primary-light dark:border-line-dark dark:bg-page-dark',
              vertical ? 'mt-1' : 'ml-1'
            )
          )}
        >
          <Plus className="size-4" />
        </button>
      )}
      {extra.right && <div {...slot('extra', cx('shrink-0', vertical ? 'pt-2' : 'ml-auto pl-3'))}>{extra.right}</div>}
    </div>
  );

  const panels = (
    <div {...slot('panels', cx('min-w-0 flex-1', vertical ? (tabPosition === 'left' ? 'pl-6' : 'pr-6') : tabPosition === 'bottom' ? 'pb-4' : 'pt-4'))}>
      {items.map((item) => {
        const active = item.key === activeKey;
        if (!active && (destroy || !visited.has(item.key))) return null;
        return (
          <div
            key={item.key}
            role="tabpanel"
            id={panelId(item.key)}
            aria-labelledby={tabId(item.key)}
            hidden={!active}
            tabIndex={0}
            data-slot="tabs-panel"
            className={tw(slot.cls('panel', 'outline-none'), item.classNames?.panel)}
            style={tabStyle(slot.sty('panel'), item.styles?.panel)}
          >
            {item.children}
          </div>
        );
      })}
    </div>
  );

  return (
    <div {...rest} {...slot('root', cx('flex', vertical ? 'flex-row' : 'flex-col'))}>
      {tabPosition === 'bottom' || tabPosition === 'right' ? (
        <>
          {panels}
          {tabBar}
        </>
      ) : (
        <>
          {tabBar}
          {panels}
        </>
      )}
    </div>
  );
}

/** Joins style layers, or undefined when there is none. */
function tabStyle(...layers) {
  const set = layers.filter(Boolean);
  return set.length ? Object.assign({}, ...set) : undefined;
}
