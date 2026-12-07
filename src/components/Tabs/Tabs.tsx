import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Plus, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { tw } from '@klaveriuzent/essential-ui-core/cx.js';
import {
  TABS_PARTS,
  tabsAddClass,
  tabsExtraClass,
  tabsIndicatorClass,
  tabsInkStyle,
  tabsItemClass,
  tabsKeyTarget,
  tabsListClass,
  tabsMode,
  tabsNavClass,
  tabsNeighbour,
  tabsPanelsClass,
  tabsRootClass,
  tabsTabClass,
} from '@klaveriuzent/essential-ui-core/recipes/tabs.js';
import { useControlled } from '../Form/context.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Plus, X };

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

  const { vertical, noInk } = tabsMode(type, tabPosition);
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
      const neighbour = tabsNeighbour(items, key);
      if (neighbour) select(neighbour.key);
    }
    onEdit?.(key, 'remove');
  };

  const onKeyDown = (e) => {
    const target = tabsKeyTarget(items, activeKey, e.key);
    if (!target) return;
    e.preventDefault();
    select(target.key);
    tabRefs.current[target.key]?.focus();
  };

  const extra = tabBarExtraContent && typeof tabBarExtraContent === 'object' && ('left' in tabBarExtraContent || 'right' in tabBarExtraContent)
    ? tabBarExtraContent
    : { right: tabBarExtraContent };

  // indicator { size, align }: a shorter ink bar, placed at the start / center / end of the tab
  const inkStyle = tabsInkStyle(ink, indicator, vertical);

  const tabBar = (
    <div {...slot('nav', tabsNavClass({ type, tabPosition }))}>
      {extra.left && <div {...slot('extra', tabsExtraClass('left', vertical))}>{extra.left}</div>}
      <div
        ref={listRef}
        role="tablist"
        aria-orientation={vertical ? 'vertical' : 'horizontal'}
        onKeyDown={onKeyDown}
        {...slot('list', tabsListClass({ type, tabPosition, centered }))}
      >
        {items.map((item) => {
          const active = item.key === activeKey;
          const closable = type === 'editable-card' && item.closable !== false;
          return (
            <div
              key={item.key}
              data-active={active || undefined}
              {...slot('item', tabsItemClass({ type, tabPosition, active }))}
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
                className={tw(slot.cls('tab', tabsTabClass({ type, size, active, closable })), item.classNames?.tab, item.className)}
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
                  {...slot('remove', TABS_PARTS.remove)}
                >
                  <X className={TABS_PARTS.removeIcon} />
                </button>
              )}
            </div>
          );
        })}
        {!noInk && indicator !== false && inkStyle && (
          <span
            aria-hidden="true"
            {...slot('indicator', tabsIndicatorClass(tabPosition), inkStyle)}
          />
        )}
      </div>
      {type === 'editable-card' && !hideAdd && (
        <button
          type="button"
          aria-label={locale.add}
          onClick={() => onEdit?.(undefined, 'add')}
          {...slot('add', tabsAddClass(vertical))}
        >
          <Plus className={TABS_PARTS.addIcon} />
        </button>
      )}
      {extra.right && <div {...slot('extra', tabsExtraClass('right', vertical))}>{extra.right}</div>}
    </div>
  );

  const panels = (
    <div {...slot('panels', tabsPanelsClass(tabPosition))}>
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
            className={tw(slot.cls('panel', TABS_PARTS.panel), item.classNames?.panel)}
            style={tabStyle(slot.sty('panel'), item.styles?.panel)}
          >
            {item.children}
          </div>
        );
      })}
    </div>
  );

  return (
    <div {...rest} {...slot('root', tabsRootClass(vertical))}>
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
