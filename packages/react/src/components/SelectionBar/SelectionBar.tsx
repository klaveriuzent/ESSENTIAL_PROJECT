import { useEffect, useRef, useState } from 'react';
import {
  SELECTION_BAR_ACTIONS,
  SELECTION_BAR_COUNT,
  selectionBarLinkClass,
  selectionBarRootClass,
} from '@klaveriuzent/essential-ui-core/recipes/selection-bar.js';
import type { SelectionBarPart, SelectionBarPlacement } from '@klaveriuzent/essential-ui-core/recipes/selection-bar.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { createPortal } from '../ConfigProvider/portal.tsx';
import Button from '../Button/Button.tsx';
import type { ButtonType } from '../Button/Button.tsx';
import Popconfirm from '../Popconfirm/Popconfirm.tsx';
import type { HTMLAttributes, KeyboardEvent, ReactNode } from 'react';

export type { SelectionBarPart, SelectionBarPlacement };

/** One action of a SelectionBar. */
export interface SelectionBarAction {
  key: string;
  label: ReactNode;
  icon?: ReactNode;
  /** A destructive action (delete, reject): red. */
  danger?: boolean;
  /** Button type. @default 'default' ('primary' for the main action) */
  type?: ButtonType;
  disabled?: boolean;
  /** Ask before running: the question, or { title, description, okText }. */
  confirm?: ReactNode | { title: ReactNode; description?: ReactNode; okText?: ReactNode };
  /** Runs the action; a returned Promise shows a spinner on the button until it settles. */
  onClick?: () => void | PromiseLike<unknown>;
}

export interface SelectionBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>, PartProps<SelectionBarPart> {
  /** How many items are selected; the bar shows when this is above 0 (unless `open` says otherwise). */
  count: number;
  /** How many items there are in all; with onSelectAll a "Select all N" button shows while count < total. */
  total?: number;
  /** The actions for the selected items, as buttons. */
  actions?: SelectionBarAction[];
  /** Clears the selection ("Clear" button, and Esc inside the bar). */
  onClear?: () => void;
  /** Selects every item, also those on other pages. */
  onSelectAll?: () => void;
  /** top: a band above the list; bottom: floating at the bottom of the screen. @default 'top' */
  placement?: SelectionBarPlacement;
  /** Shown or hidden. @default count > 0 */
  open?: boolean;
  /** Extra content between the count and the actions (e.g. the total amount of the selected rows). */
  extra?: ReactNode;
  /** Own buttons after the actions. */
  children?: ReactNode;
  /** Texts. */
  locale?: Partial<typeof DEFAULT_LOCALE>;
}

const DEFAULT_LOCALE = {
  selected: (n: number) => `${n} selected`,
  selectedOf: (n: number, total: number) => `${n} of ${total} selected`,
  selectAll: (total: number) => `Select all ${total}`,
  clear: 'Clear',
  label: 'Actions for the selection',
};

/**
 * A bar for acting on many selected items at once: it shows how many are selected and buttons such as
 * Approve, Export or Delete, plus "Select all N" and "Clear". Inline above a list, or floating at the
 * bottom of the screen. Table shows one by itself through rowSelection.actions.
 * Defaults for every SelectionBar can come from <ConfigProvider components={{ SelectionBar: {...} }}>.
 */
export default function SelectionBar(props: SelectionBarProps) {
  const {
    count,
    total,
    actions,
    onClear,
    onSelectAll,
    placement = 'top',
    open: openProp,
    extra,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    children,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('SelectionBar', props);
  const locale = useComponentLocale('SelectionBar', DEFAULT_LOCALE, localeProp);
  const slot = slots('selection-bar', { className, style, classNames, styles });
  const open = openProp ?? count > 0;
  const rootRef = useRef<HTMLDivElement>(null);

  // a floating bar that closes while focus is inside it gives focus back to the page body's flow
  const wasOpen = useRef(open);
  useEffect(() => {
    if (wasOpen.current && !open && rootRef.current?.contains(document.activeElement)) (document.activeElement as HTMLElement | null)?.blur();
    wasOpen.current = open;
  }, [open]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape' && onClear && !e.defaultPrevented) {
      e.preventDefault();
      onClear();
    }
  };

  // actions whose onClick returned a Promise that has not settled yet
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const run = (a: SelectionBarAction) => {
    const result = a.onClick?.();
    if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
      setBusy((b) => ({ ...b, [a.key]: true }));
      const done = () => setBusy((b) => ({ ...b, [a.key]: false }));
      (result as PromiseLike<unknown>).then(done, done);
    }
    return result;
  };

  const bottom = placement === 'bottom';
  const size = 'small';
  const button = (a: SelectionBarAction) => {
    const b = (
      <Button
        key={a.key}
        size={size}
        type={a.type ?? (bottom ? 'text' : 'default')}
        danger={a.danger}
        icon={a.icon}
        disabled={a.disabled}
        loading={busy[a.key]}
        onClick={a.confirm ? undefined : () => void run(a)}
        className={bottom && !a.type ? (a.danger ? 'text-red-300 hover:bg-white/10 hover:text-red-200' : 'text-white hover:bg-white/10 hover:text-white') : undefined}
      >
        {a.label}
      </Button>
    );
    if (!a.confirm) return b;
    const c = typeof a.confirm === 'object' && a.confirm !== null && 'title' in a.confirm ? a.confirm : { title: a.confirm as ReactNode };
    return (
      <Popconfirm key={a.key} title={c.title} description={c.description} okText={c.okText} okButtonProps={{ danger: a.danger }} onConfirm={() => run(a)} placement={bottom ? 'top' : 'bottom'}>
        {b}
      </Popconfirm>
    );
  };

  const countText = total !== undefined ? locale.selectedOf(count, total) : locale.selected(count);
  const bar = (
    <div
      ref={rootRef}
      role="toolbar"
      aria-label={locale.label}
      aria-hidden={open ? undefined : true}
      inert={!open || undefined}
      onKeyDown={onKeyDown}
      {...rest}
      {...slot('root', selectionBarRootClass(placement, open))}
    >
      <span aria-live="polite" {...slot('count', SELECTION_BAR_COUNT)}>
        {countText}
      </span>
      {onSelectAll && total !== undefined && count < total && (
        <button type="button" onClick={onSelectAll} {...slot('selectAll', selectionBarLinkClass(placement))}>
          {locale.selectAll(total)}
        </button>
      )}
      {extra}
      <div {...slot('actions', SELECTION_BAR_ACTIONS)}>
        {actions?.map(button)}
        {children}
        {onClear && (
          <button type="button" onClick={onClear} {...slot('clear', selectionBarLinkClass(placement) + ' ms-1 px-1.5')}>
            {locale.clear}
          </button>
        )}
      </div>
    </div>
  );
  // the floating bar goes to <body> so a parent's overflow or transform cannot clip or move it
  return bottom && typeof document !== 'undefined' ? createPortal(<div data-popup="">{bar}</div>, document.body) : bar;
}
