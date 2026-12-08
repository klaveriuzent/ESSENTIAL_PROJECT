import { Fragment } from 'react';
import { ChevronDown, ChevronRight } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import Dropdown from '../Dropdown/Dropdown.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, Key, MouseEvent, ReactNode } from 'react';
import type { DropdownMenu } from '../Dropdown/Dropdown.tsx';

/** Parts of a Breadcrumb (classNames / styles keys; data-slot="breadcrumb-<part>"). */
export type BreadcrumbPart = 'root' | 'list' | 'item' | 'link' | 'current' | 'text' | 'separator';

export interface BreadcrumbItem {
  /** Unique key (defaults to the position) */
  key?: Key;
  /** Text, may contain an icon */
  title?: ReactNode;
  /** Link URL */
  href?: string;
  /** Path segment; joined with the previous items */
  path?: string;
  /** Called when clicked */
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
  /** Dropdown menu of sibling pages (Dropdown menu shape) */
  menu?: DropdownMenu;
  /** Custom divider after this item */
  separator?: ReactNode;
  /** Extra class on this item's <li> */
  className?: string;
}

export interface BreadcrumbProps extends Omit<HTMLAttributes<HTMLElement>, 'className' | 'style' | 'children'>, PartProps<BreadcrumbPart> {
  /** Trail items. @default [] */
  items?: BreadcrumbItem[];
  /** Divider. @default small chevron (›) */
  separator?: ReactNode;
  /** Custom item rendering, e.g. router links */
  itemRender?: { itemRender(item: BreadcrumbItem, params: Record<string, unknown>, items: BreadcrumbItem[], paths: string[]): ReactNode }['itemRender'];
  /** Passed to itemRender. @default {} */
  params?: Record<string, unknown>;
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'Breadcrumb'>;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, ChevronRight };

// the current (last) item: full text color and a heavier weight, not the muted link color
const currentClass = 'inline-flex items-center gap-1 font-medium text-ink dark:text-ink-dark [&_svg]:size-4';

const linkClass =
  'inline-flex items-center gap-1 rounded px-1 -mx-1 text-ink/65 transition-colors hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-4';

const DEFAULT_LOCALE = { label: 'Breadcrumb' };

/**
 * Breadcrumb trail.
 *
 * @param {{title, href?, onClick?, menu?, className?}[]} items
 *        menu = Dropdown menu ({ items, onClick }) to jump to sibling pages
 * @param {React.ReactNode} separator   default a small chevron (›); '/' or any element works too
 * @param {(item, params, items, paths) => React.ReactNode} itemRender  custom rendering, e.g. router links
 * @param {object} params        passed to itemRender
 * @param {object} classNames / styles   class / style per part: root, list, item, link, current, text, separator
 *                                       (parts carry data-slot="breadcrumb-<part>")
 * Defaults can come from <ConfigProvider components={{ Breadcrumb: {...} }}>.
 */
export default function Breadcrumb(props: BreadcrumbProps) {
  const { locale: localeProp, items = [], separator: separatorProp, itemRender, params = {}, className, style, classNames, styles, ...rest } = useComponentProps('Breadcrumb', props);
  const slot = slots('breadcrumb', { className, style, classNames, styles });
  const { ChevronDown, ChevronRight } = useIcons(ICONS);
  const separator = separatorProp === undefined ? <ChevronRight /> : separatorProp;
  const locale = useComponentLocale('Breadcrumb', DEFAULT_LOCALE, localeProp);
  const paths: string[] = [];

  return (
    <nav aria-label={locale.label} {...rest} {...slot('root', 'text-sm')}>
      <ol {...slot('list', 'flex flex-wrap items-center gap-y-1')}>
        {items.map((item, i) => {
          const last = i === items.length - 1;
          if (item.path) paths.push(item.path.replace(/^\//, ''));
          const href = item.href ?? (item.path ? `#/${paths.join('/')}` : undefined);

          let node: ReactNode;
          if (itemRender) {
            node = itemRender(item, params, items, [...paths]);
          } else if (last) {
            node = (
              <span aria-current="page" {...slot('current', currentClass)}>
                {item.title}
              </span>
            );
          } else if (href || item.onClick) {
            node = (
              <a
                href={href ?? '#'}
                onClick={(e) => {
                  if (!href) e.preventDefault(); // onClick only: do not jump to "#"
                  item.onClick?.(e);
                }}
                {...slot('link', linkClass)}
              >
                {item.title}
              </a>
            );
          } else {
            node = <span {...slot('text', 'inline-flex items-center gap-1 text-ink/65 dark:text-ink-dark/65 [&_svg]:size-4')}>{item.title}</span>;
          }

          if (item.menu && !itemRender) {
            // the title itself opens the menu; no extra link styling around it
            node = (
              <Dropdown menu={item.menu} placement="bottomLeft">
                <span {...slot(last ? 'current' : 'link', cx(last ? currentClass : linkClass, 'cursor-pointer'))}>
                  {item.title}
                  <ChevronDown className="!size-3.5" />
                </span>
              </Dropdown>
            );
          }

          return (
            <Fragment key={item.key ?? i}>
              <li {...slot('item', cx('inline-flex items-center', item.className))}>{node}</li>
              {!last && (
                <li aria-hidden="true" {...slot('separator', 'mx-1.5 inline-flex items-center text-ink/65 dark:text-ink-dark/65 [&_svg]:size-3.5')}>
                  {item.separator ?? separator}
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
