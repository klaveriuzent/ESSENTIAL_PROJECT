import { useEffect, useId, useRef } from 'react';
import { createPortal } from '../ConfigProvider/portal.jsx';
import { X } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useOverlay, usePresence } from '../../lib/overlay.js';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { X };

const PLACEMENT = {
  // 'start' = the same hidden look for the enter animation (CSS @starting-style)
  right: { panel: 'inset-y-0 right-0', hidden: 'translate-x-full', start: 'starting:translate-x-full', horizontal: true },
  left: { panel: 'inset-y-0 left-0', hidden: '-translate-x-full', start: 'starting:-translate-x-full', horizontal: true },
  top: { panel: 'inset-x-0 top-0', hidden: '-translate-y-full', start: 'starting:-translate-y-full', horizontal: false },
  bottom: { panel: 'inset-x-0 bottom-0', hidden: 'translate-y-full', start: 'starting:translate-y-full', horizontal: false },
};

const DEFAULT_LOCALE = { close: 'Close' };

/**
 * Panel that slides in from an edge of the screen.
 *
 * @param {boolean} open
 * @param {React.ReactNode} title
 * @param {(e) => void} onClose             × button, the mask, and Esc
 * @param {'right'|'left'|'top'|'bottom'} placement
 * @param {'default'|'large'} size          default 378px, large 736px
 * @param {number|string} width             overrides size (left/right)
 * @param {number|string} height            overrides size (top/bottom)
 * @param {React.ReactNode} extra           actions on the right of the header
 * @param {React.ReactNode} footer
 * @param {boolean} closable
 * @param {React.ReactNode|false} closeIcon replaces the × icon; false / null hides the button
 * @param {boolean} mask
 * @param {boolean} maskClosable
 * @param {boolean} keyboard                Esc closes
 * @param {boolean} destroyOnHidden         unmount the content when closed (destroyOnClose also works)
 * @param {(open: boolean) => void} afterOpenChange
 * @param {(node) => React.ReactNode} drawerRender   wraps the drawer panel
 * @param {string} className / style        on the drawer panel (role="dialog"); id, aria-*, data-* too
 * @param {object} classNames / styles      class / style per part: root (the drawer panel), mask, header,
 *                                          close, title, extra, body, footer
 *                                          (parts carry data-slot="drawer-<part>", the panel "drawer")
 * Defaults for every Drawer can come from <ConfigProvider components={{ Drawer: {...} }}>.
 */
export default function Drawer(props) {
  const {
  locale: localeProp,
  open = false,
  title,
  onClose,
  placement = 'right',
  size = 'default',
  width,
  height,
  extra,
  footer,
  closable = true,
  closeIcon,
  mask = true,
  maskClosable = true,
  keyboard = true,
  destroyOnHidden,
  destroyOnClose,
  afterOpenChange,
  drawerRender,
  zIndex = 1000,
  className,
  style,
  classNames,
  styles,
  children,
  ...rest // id, aria-*, data-* reach the drawer panel
  } = useComponentProps('Drawer', props);
  const slot = slots('drawer', { className, style, classNames, styles });
  const { X } = useIcons(ICONS);
  const locale = useComponentLocale('Drawer', DEFAULT_LOCALE, localeProp);
  const { mounted, visible } = usePresence(open, 300);
  const panelRef = useRef(null);
  const titleId = useId();
  const everOpened = useRef(false);
  const reported = useRef(open);
  // Without a mask the page stays usable, so Tab may leave the drawer.
  useOverlay(open, { onEscape: onClose, keyboard, panelRef, trapFocus: !!mask, lockScroll: !!mask });

  // afterOpenChange fires when the open / close animation has finished.
  useEffect(() => {
    const settled = open ? visible : !mounted;
    if (settled && reported.current !== open) {
      reported.current = open;
      const t = setTimeout(() => afterOpenChange?.(open), open ? 300 : 0);
      return () => clearTimeout(t);
    }
  }, [open, visible, mounted]); // eslint-disable-line react-hooks/exhaustive-deps

  if (mounted) everOpened.current = true;
  const keepAlive = !(destroyOnHidden ?? destroyOnClose) && everOpened.current;
  if ((!mounted && !keepAlive) || typeof document === 'undefined') return null; // server render: portal needs document.body

  const p = PLACEMENT[placement] ?? PLACEMENT.right;
  const defaultSize = size === 'large' ? 736 : 378;
  const sizeStyle = p.horizontal
    ? { width: width ?? defaultSize, maxWidth: '100vw' }
    : { height: height ?? defaultSize, maxHeight: '100vh' };
  const showClose = closable && closeIcon !== false && closeIcon !== null;

  const panel = (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal={mask || undefined}
      aria-labelledby={title ? titleId : undefined}
      tabIndex={-1}
      {...rest}
      {...slot(
        'root',
        cx(
          'absolute flex flex-col bg-surface text-ink shadow-2xl outline-none transition-transform duration-300 ease-out dark:bg-surface-dark dark:text-ink-dark',
          p.panel,
          visible ? cx('translate-x-0 translate-y-0', p.start) : p.hidden
        ),
        { ...sizeStyle, pointerEvents: 'auto' }
      )}
    >
      {(title || showClose || extra) && (
        <div {...slot('header', 'flex shrink-0 items-center gap-3 border-b border-line px-6 py-4 dark:border-line-dark')}>
          {showClose && (
            <button
              type="button"
              aria-label={locale.close}
              onClick={onClose}
              {...slot(
                'close',
                '-ml-1.5 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded text-ink/65 transition-colors hover:bg-black/5 hover:text-ink dark:hover:text-ink-dark dark:text-ink-dark/65 dark:hover:bg-white/10'
              )}
            >
              {closeIcon === undefined || closeIcon === true ? <X className="size-4" /> : closeIcon}
            </button>
          )}
          <div id={titleId} {...slot('title', 'min-w-0 flex-1 truncate text-base font-semibold')}>
            {title}
          </div>
          {extra && <div {...slot('extra', 'flex shrink-0 items-center gap-2')}>{extra}</div>}
        </div>
      )}
      <div {...slot('body', 'min-h-0 flex-1 overflow-auto p-6 text-sm')}>{children}</div>
      {footer && <div {...slot('footer', 'shrink-0 border-t border-line px-6 py-3 dark:border-line-dark')}>{footer}</div>}
    </div>
  );

  return createPortal(
    <div className={cx(!mounted && 'hidden')} style={{ position: 'fixed', inset: 0, zIndex, pointerEvents: mask ? undefined : 'none' }}>
      {mask && (
        <div
          aria-hidden="true"
          onClick={(e) => maskClosable && onClose?.(e)}
          {...slot('mask', cx('absolute inset-0 bg-black/45 transition-opacity duration-300', visible ? 'opacity-100 starting:opacity-0' : 'opacity-0'))}
        />
      )}
      {drawerRender ? drawerRender(panel) : panel}
    </div>,
    document.body
  );
}
