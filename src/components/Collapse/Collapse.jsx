import { useEffect, useId, useState } from 'react';
import { ChevronRight } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useControlled } from '../Form/context.js';
import { mergeProps, slots, useComponentProps } from '../ConfigProvider/componentProps.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronRight };

const SIZES = {
  small: { header: 'px-3 py-1.5 text-sm', body: 'px-3 py-2 text-sm' },
  middle: { header: 'px-4 py-3', body: 'px-4 py-4' },
  large: { header: 'px-6 py-4 text-base', body: 'px-6 py-5' },
};

/** With collapsible="icon" only the arrow toggles, so it gets the button props itself. */
const arrowNode = (mode, arrow, toggleProps) =>
  mode === 'icon' && arrow ? (
    <span {...toggleProps} className="flex cursor-pointer rounded outline-none focus-visible:ring-2 focus-visible:ring-primary/30">
      {arrow}
    </span>
  ) : (
    arrow
  );

const toKeys = (v) => (v === undefined || v === null ? [] : [].concat(v).map(String));

/**
 * Expandable panels. Set `accordion` so only one panel is open at a time.
 *
 * @param {{key, label, children, extra?, showArrow?, collapsible?, forceRender?, className?, style?, classNames?, styles?}[]} items
 *        an item's className / style go on its panel; its classNames / styles go over the Collapse ones
 * @param {string|string[]} activeKey / defaultActiveKey   open panel(s)
 * @param {(keys: string[] | string) => void} onChange     array, or a single key (or undefined) in accordion mode
 * @param {boolean} accordion                only one panel open at a time
 * @param {boolean} bordered                 outer border (joined look); false also picks the joined look
 * @param {boolean} ghost                    no background or border
 * @param {'separated'|'joined'} variant     separated (default): every panel is its own card with a gap
 *                                           between them, the open one gets a soft primary outline; joined = all
 *                                           panels in one box with lines between them
 * @param {'large'|'middle'|'small'} size
 * @param {'start'|'end'} expandIconPosition
 * @param {({isActive}) => ReactNode} expandIcon
 * @param {'header'|'icon'|'disabled'} collapsible   which part toggles the panel
 * @param {boolean} destroyOnHidden          unmount closed panels (by default opened panels stay mounted)
 * @param {object} classNames / styles       class / style per part: root, item, header, icon, label, extra, panel,
 *                                           content (parts carry data-slot="collapse-<part>")
 * Defaults can come from <ConfigProvider components={{ Collapse: {...} }}>.
 */
export default function Collapse(props) {
  const {
  items = [],
  activeKey,
  defaultActiveKey,
  onChange,
  accordion = false,
  bordered = true,
  ghost = false,
  variant: variantProp,
  size = 'middle',
  expandIconPosition = 'start',
  expandIcon,
  collapsible,
  destroyOnHidden = false,
  className,
  style,
  classNames,
  styles,
  ...rest
  } = useComponentProps('Collapse', props);
  const slot = slots('collapse', { className, style, classNames, styles });
  // an item with its own classNames / styles gets its own part helper
  const slotFor = (item) =>
    item.classNames || item.styles ? slots('collapse', mergeProps({ classNames, styles }, { classNames: item.classNames, styles: item.styles })) : slot;
  const { ChevronRight } = useIcons(ICONS);
  const [raw, setRaw] = useControlled(activeKey === undefined ? undefined : toKeys(activeKey), toKeys(defaultActiveKey));
  const open = accordion ? raw.slice(0, 1) : raw;
  const [visited, setVisited] = useState(() => new Set(open));
  const baseId = useId();
  const s = SIZES[size] ?? SIZES.middle;
  const variant = variantProp ?? (bordered === false ? 'joined' : 'separated');
  const separated = variant === 'separated' && !ghost;

  if (open.some((k) => !visited.has(k))) setVisited(new Set([...visited, ...open]));

  // destroyOnHidden: a panel that just closed stays mounted for the close animation (200ms).
  const [prevOpen, setPrevOpen] = useState(open);
  const [closing, setClosing] = useState([]);
  if (prevOpen.join(',') !== open.join(',')) {
    const gone = prevOpen.filter((k) => !open.includes(k));
    setPrevOpen(open);
    if (destroyOnHidden && gone.length) setClosing((c) => [...c, ...gone]);
  }
  useEffect(() => {
    if (!closing.length) return undefined;
    const t = setTimeout(() => setClosing([]), 200);
    return () => clearTimeout(t);
  }, [closing]);

  const toggle = (key) => {
    const isOpen = open.includes(key);
    const next = accordion ? (isOpen ? [] : [key]) : isOpen ? open.filter((k) => k !== key) : [...open, key];
    setRaw(next);
    onChange?.(accordion ? next[0] : next);
  };

  return (
    <div
      {...rest}
      {...slot(
        'root',
        cx(
          'text-ink dark:text-ink-dark',
          separated
            ? 'flex flex-col gap-2'
            : cx('overflow-hidden', ghost ? '' : bordered ? 'rounded-lg border border-line bg-page dark:border-line-dark dark:bg-page-dark' : 'bg-page dark:bg-page-dark')
        )
      )}
    >
      {items.map((item, i) => {
        const key = String(item.key ?? i);
        const isOpen = open.includes(key);
        const mode = item.collapsible ?? collapsible;
        const disabled = mode === 'disabled';
        const headerId = `${baseId}-h-${key}`;
        const panelId = `${baseId}-p-${key}`;
        const part = slotFor(item);
        const arrow =
          item.showArrow === false ? null : (
            <span {...part('icon', 'flex shrink-0 items-center text-ink/65 dark:text-ink-dark/65')}>
              {expandIcon ? expandIcon({ isActive: isOpen }) : <ChevronRight className={cx('size-4 transition-transform duration-200', isOpen && 'rotate-90')} />}
            </span>
          );
        const toggleProps = disabled
          ? { 'aria-disabled': true }
          : {
              role: 'button',
              tabIndex: 0,
              'aria-expanded': isOpen,
              'aria-controls': panelId,
              onClick: () => toggle(key),
              onKeyDown: (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), toggle(key)),
            };
        const keep = isOpen || closing.includes(key) || (!destroyOnHidden && (visited.has(key) || item.forceRender));
        const itemProps = part(
          'item',
          cx(
            separated
              ? cx(
                  'overflow-hidden rounded-lg border bg-surface transition-[border-color,box-shadow] dark:bg-surface-dark',
                  isOpen ? 'border-primary/40 shadow-sm dark:border-primary/50' : 'border-line dark:border-line-dark'
                )
              : !ghost && i > 0 && 'border-t border-line dark:border-line-dark',
            item.className
          )
        );
        if (item.style) itemProps.style = { ...itemProps.style, ...item.style };

        return (
          <div key={key} data-open={isOpen || undefined} {...itemProps}>
            <div
              id={headerId}
              {...(mode === 'icon' ? {} : toggleProps)}
              {...part(
                'header',
                cx(
                  'flex items-center gap-3 outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-inset',
                  s.header,
                  disabled ? 'cursor-not-allowed opacity-50' : mode === 'icon' ? '' : 'cursor-pointer select-none'
                )
              )}
            >
              {/* order: arrow? · label · extra · arrow? — the arrow goes first or last, extra always stays right of the label */}
              {expandIconPosition !== 'end' && arrowNode(mode, arrow, toggleProps)}
              <span {...part('label', 'min-w-0 flex-1')}>{item.label}</span>
              {item.extra && (
                // clicks on extra (e.g. a settings button) should not toggle the panel
                <span {...part('extra', 'flex shrink-0 items-center')} onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                  {item.extra}
                </span>
              )}
              {expandIconPosition === 'end' && arrowNode(mode, arrow, toggleProps)}
            </div>
            {/* grid-rows 0fr -> 1fr animates the height without measuring it */}
            <div
              id={panelId}
              role="region"
              aria-labelledby={headerId}
              hidden={!keep}
              {...part('panel', cx('grid transition-[grid-template-rows] duration-200 ease-in-out', isOpen ? 'grid-rows-[1fr] starting:grid-rows-[0fr]' : 'grid-rows-[0fr]'))}
            >
              <div className="overflow-hidden" inert={!isOpen || undefined}>
                {keep && (
                  <div
                    {...part(
                      'content',
                      cx(
                        s.body,
                        separated
                          ? 'border-t border-black/5 dark:border-white/10'
                          : !ghost && 'border-t border-line bg-surface dark:border-line-dark dark:bg-surface-dark'
                      )
                    )}
                  >
                    {item.children}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
