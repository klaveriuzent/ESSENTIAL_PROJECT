import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronRight, Minus } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx } from '../../lib/cx.js';
import { useControlled } from '../Form/context.js';
import { conductCheck, indexTree, parentKeys, searchTree, textOfTitle, toggleCheck, visibleRows } from './treeUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, ChevronRight, Minus };

const DEFAULT_LOCALE = { empty: 'No data' };
const INDENT = 'w-6'; // one level of indentation; guide lines sit in its middle

const defaultMatch = (search) => (node) => textOfTitle(node.title).toLowerCase().includes(search.toLowerCase());

/** The title with the searched text marked. */
function Highlight({ title, search }) {
  if (!search || typeof title !== 'string') return title;
  const i = title.toLowerCase().indexOf(search.toLowerCase());
  if (i < 0) return title;
  return (
    <>
      {title.slice(0, i)}
      <mark className="rounded-sm bg-warning/35 text-inherit dark:bg-warning/30">{title.slice(i, i + search.length)}</mark>
      {title.slice(i + search.length)}
    </>
  );
}

/** Checkbox look drawn without an input: the whole row is the control for screen readers. */
function CheckMark({ state, disabled }) {
  const { Check, Minus } = useIcons(ICONS);
  const on = state === true;
  const mixed = state === 'mixed';
  return (
    <span
      aria-hidden="true"
      className={cx(
        'flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border-[1.5px] text-white transition-colors',
        on || mixed ? 'border-primary bg-primary' : 'border-ink/30 bg-surface dark:border-ink-dark/30 dark:bg-surface-dark',
        disabled && 'opacity-50',
        !disabled && !on && !mixed && 'group-hover/row:border-primary'
      )}
    >
      {on && <Check strokeWidth={3.5} className="size-3" />}
      {mixed && <Minus strokeWidth={3.5} className="size-3" />}
    </span>
  );
}

/**
 * Nested data shown as an expandable tree: organization units, cost centers, material categories.
 *
 * @param {{ key, title, children?, disabled?, disableCheckbox?, selectable?, checkable?, isLeaf?, icon? }[]} treeData
 * @param {boolean} checkable          a checkbox per node; checking a parent checks its subtree
 * @param {boolean} checkStrictly      parent and children checked independently
 * @param {string[]} checkedKeys / defaultCheckedKeys
 * @param {(checkedKeys, { checked, node, halfCheckedKeys }) => void} onCheck
 * @param {boolean} selectable         click a row to select it (default true)
 * @param {boolean} multiple           select several rows
 * @param {string[]} selectedKeys / defaultSelectedKeys
 * @param {(selectedKeys, { selected, node }) => void} onSelect
 * @param {string[]} expandedKeys / defaultExpandedKeys
 * @param {boolean} defaultExpandAll
 * @param {(expandedKeys, { expanded, node }) => void} onExpand
 * @param {boolean} showLine           guide lines between parents and children
 * @param {ReactNode|(node) => ReactNode} icon   icon before every title (a node's own icon wins)
 * @param {string} searchValue         show only matching branches, expand them and mark the text
 * @param {(node) => boolean} filterTreeNode    custom match for searchValue
 * @param {(node) => ReactNode} titleRender
 * @param {number} height              max height in px; scrolls beyond it
 */
export default function Tree({
  treeData = [],
  checkable = false,
  checkStrictly = false,
  checkedKeys: checkedProp,
  defaultCheckedKeys = [],
  onCheck,
  selectable = true,
  multiple = false,
  selectedKeys: selectedProp,
  defaultSelectedKeys = [],
  onSelect,
  expandedKeys: expandedProp,
  defaultExpandedKeys,
  defaultExpandAll = false,
  onExpand,
  showLine = false,
  icon,
  searchValue = '',
  filterTreeNode,
  titleRender,
  height,
  disabled = false,
  locale: localeProp,
  onKeyDown: onKeyDownProp,
  id: idProp,
  className,
  style,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
}) {
  const { ChevronRight } = useIcons(ICONS);
  const locale = useComponentLocale('Tree', DEFAULT_LOCALE, localeProp);
  const index = useMemo(() => indexTree(treeData), [treeData]);
  const autoId = useId();
  const baseId = idProp ?? autoId;

  const [expandedList, setExpanded] = useControlled(expandedProp, defaultExpandedKeys ?? (defaultExpandAll ? parentKeys(index) : []));
  const [selectedList, setSelected] = useControlled(selectedProp, defaultSelectedKeys);
  const [checkedList, setChecked] = useControlled(checkedProp, defaultCheckedKeys);

  const search = searchValue.trim();
  const found = useMemo(() => (search ? searchTree(index, filterTreeNode ?? defaultMatch(search)) : null), [index, search, filterTreeNode]);
  // while searching, the branches leading to a match open by themselves
  const expanded = useMemo(() => new Set([...(expandedList ?? []), ...(found?.ancestors ?? [])]), [expandedList, found]);
  const rows = useMemo(() => visibleRows(treeData, expanded, found?.visible), [treeData, expanded, found]);

  const checkState = useMemo(() => {
    if (!checkable) return null;
    if (checkStrictly) return { checked: new Set(checkedList ?? []), half: new Set() };
    return conductCheck(index, checkedList ?? []);
  }, [checkable, checkStrictly, index, checkedList]);

  const selected = new Set(selectedList ?? []);
  const [active, setActive] = useState(null);
  const [ringOn, setRingOn] = useState(false); // keyboard focus: show the active row outline
  const listRef = useRef(null);
  const activeKey = rows.some((r) => r.key === active) ? active : (rows.find((r) => selected.has(r.key)) ?? rows[0])?.key;
  const rowId = (key) => `${baseId}-${String(key).replace(/\s+/g, '_')}`;

  // keep the keyboard row in view (only while using the keyboard, so loading a page never scrolls)
  useLayoutEffect(() => {
    if (activeKey == null || !ringOn) return;
    listRef.current?.querySelector(`[data-key="${CSS.escape(String(activeKey))}"]`)?.scrollIntoView?.({ block: 'nearest' });
  }, [activeKey, ringOn]);

  // forget a remembered row once it leaves the tree
  useEffect(() => {
    if (active != null && !index.byKey.has(active)) setActive(null);
  }, [active, index]);

  const nodeDisabled = (node) => disabled || !!node.disabled;

  const toggleExpand = (row) => {
    if (!row.hasChildren) return;
    const on = !expanded.has(row.key);
    const next = on ? [...(expandedList ?? []), row.key] : (expandedList ?? []).filter((k) => k !== row.key);
    setExpanded(next);
    onExpand?.(next, { expanded: on, node: row.node });
  };

  const select = (row) => {
    const { node } = row;
    if (!selectable || nodeDisabled(node) || node.selectable === false) return;
    const was = selected.has(row.key);
    const next = multiple ? (was ? [...selected].filter((k) => k !== row.key) : [...selected, row.key]) : was ? [] : [row.key];
    setSelected(next);
    onSelect?.(next, { selected: !was, node });
  };

  const check = (row) => {
    const { node } = row;
    if (!checkable || nodeDisabled(node) || node.disableCheckbox || node.checkable === false) return;
    const on = !checkState.checked.has(row.key);
    const next = toggleCheck(index, checkedList ?? [], row.key, on, checkStrictly);
    const keys = index.order.filter((k) => next.checked.has(k));
    setChecked(keys);
    onCheck?.(keys, { checked: on, node, halfCheckedKeys: index.order.filter((k) => next.half.has(k)) });
  };

  const onRowClick = (row) => {
    setActive(row.key);
    if (selectable && row.node.selectable !== false) select(row);
    else if (checkable) check(row);
    else toggleExpand(row);
  };

  const onKeyDown = (e) => {
    onKeyDownProp?.(e);
    if (e.defaultPrevented || !rows.length) return;
    const i = Math.max(0, rows.findIndex((r) => r.key === activeKey));
    const row = rows[i];
    const go = (j) => {
      setRingOn(true);
      setActive(rows[Math.max(0, Math.min(rows.length - 1, j))].key);
    };
    const handled = {
      ArrowDown: () => go(i + 1),
      ArrowUp: () => go(i - 1),
      Home: () => go(0),
      End: () => go(rows.length - 1),
      ArrowRight: () => {
        if (row.hasChildren && !row.expanded) toggleExpand(row);
        else if (row.expanded) go(i + 1);
      },
      ArrowLeft: () => {
        if (row.expanded) toggleExpand(row);
        else {
          const parent = index.byKey.get(row.key)?.parent;
          const j = rows.findIndex((r) => r.key === parent);
          if (j >= 0) go(j);
        }
      },
      Enter: () => (selectable && row.node.selectable !== false ? select(row) : checkable ? check(row) : toggleExpand(row)),
      ' ': () => (checkable ? check(row) : selectable ? select(row) : toggleExpand(row)),
    }[e.key];
    if (!handled) return;
    e.preventDefault();
    handled();
  };

  const iconOf = (node) => {
    const own = node.icon ?? icon;
    return typeof own === 'function' ? own(node) : own;
  };

  return (
    <div
      ref={listRef}
      role="tree"
      tabIndex={rows.length ? 0 : -1}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-multiselectable={(selectable && multiple) || checkable || undefined}
      aria-activedescendant={activeKey != null ? rowId(activeKey) : undefined}
      aria-disabled={disabled || undefined}
      onKeyDown={onKeyDown}
      onFocus={(e) => e.target === e.currentTarget && setRingOn(e.currentTarget.matches(':focus-visible'))}
      onBlur={() => setRingOn(false)}
      className={cx('group/tree overflow-auto rounded-md text-sm text-ink outline-none [scrollbar-width:thin] dark:text-ink-dark', className)}
      style={{ maxHeight: height, ...style }}
    >
      {rows.length === 0 && <div className="px-3 py-4 text-center text-ink/65 dark:text-ink-dark/65">{locale.empty}</div>}
      {rows.map((row) => {
        const { node, key } = row;
        const off = nodeDisabled(node);
        const isSelected = selected.has(key);
        const state = checkState ? (checkState.checked.has(key) ? true : checkState.half.has(key) ? 'mixed' : false) : undefined;
        const isActive = key === activeKey;
        const ic = iconOf(node);
        return (
          <div
            key={key}
            id={rowId(key)}
            data-key={key}
            role="treeitem"
            aria-level={row.depth + 1}
            aria-setsize={row.setsize}
            aria-posinset={row.posinset}
            aria-expanded={row.hasChildren ? row.expanded : undefined}
            aria-selected={selectable && node.selectable !== false ? isSelected : undefined}
            aria-checked={checkState ? state : undefined}
            aria-disabled={off || undefined}
            onClick={() => !off && onRowClick(row)}
            className={cx(
              'group/row relative flex min-h-8 items-stretch rounded-md pr-2 select-none',
              off ? 'cursor-not-allowed text-ink/65 dark:text-ink-dark/65' : 'cursor-pointer hover:bg-black/[0.04] dark:hover:bg-white/[0.06]',
              isSelected && !off && 'bg-primary/10 text-primary-strong hover:bg-primary/15 dark:bg-primary/20 dark:text-primary-light',
              isActive && ringOn && 'ring-2 ring-primary/40 ring-inset'
            )}
          >
            {/* indentation, with a guide line for each ancestor that still has siblings below */}
            {row.lines.map((more, d) => (
              <span key={d} aria-hidden="true" className={cx('relative shrink-0', INDENT)}>
                {showLine && more && <span className="absolute inset-y-0 left-1/2 border-l border-line dark:border-line-dark" />}
              </span>
            ))}
            <span
              aria-hidden="true"
              onClick={(e) => {
                if (!row.hasChildren) return;
                e.stopPropagation();
                setActive(key);
                toggleExpand(row);
              }}
              className={cx('relative flex shrink-0 items-center justify-center', INDENT, row.hasChildren && 'rounded hover:bg-black/5 dark:hover:bg-white/10')}
            >
              {showLine && row.depth > 0 && (
                <>
                  <span className={cx('absolute top-0 left-0 border-l border-line dark:border-line-dark', row.last ? 'h-1/2' : 'h-full')} />
                  <span className="absolute top-1/2 left-0 w-1/2 border-t border-line dark:border-line-dark" />
                </>
              )}
              {row.hasChildren ? (
                <ChevronRight className={cx('relative size-4 text-ink/65 transition-transform dark:text-ink-dark/65', row.expanded && 'rotate-90')} />
              ) : (
                showLine && row.depth === 0 && <span className="size-1 rounded-full bg-ink/25 dark:bg-ink-dark/25" />
              )}
            </span>
            {checkState && (
              <span
                className="flex shrink-0 items-center pr-2"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!off) {
                    setActive(key);
                    check(row);
                  }
                }}
              >
                <CheckMark state={state} disabled={off || node.disableCheckbox} />
              </span>
            )}
            <span className="flex min-w-0 flex-1 items-center gap-2 py-1">
              {ic && <span className="flex shrink-0 text-ink/65 dark:text-ink-dark/65 [&_svg]:size-4">{ic}</span>}
              <span className={cx('min-w-0 truncate', found?.matched.has(key) && 'font-medium')}>
                {titleRender ? titleRender(node) : <Highlight title={node.title} search={search} />}
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );
}
