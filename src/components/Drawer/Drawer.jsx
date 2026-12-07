import { useEffect, useId, useRef } from 'react';
import { createPortal } from '../ConfigProvider/portal.jsx';
import { X } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { DRAWER_DURATION, DRAWER_Z_INDEX, drawerLook } from '@klaveriuzent/essential-ui-core/recipes/drawer.js';
import { useOverlay, usePresence } from '../../lib/overlay.js';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { X };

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
  zIndex = DRAWER_Z_INDEX,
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
  const { mounted, visible } = usePresence(open, DRAWER_DURATION);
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
      const t = setTimeout(() => afterOpenChange?.(open), open ? DRAWER_DURATION : 0);
      return () => clearTimeout(t);
    }
  }, [open, visible, mounted]); // eslint-disable-line react-hooks/exhaustive-deps

  if (mounted) everOpened.current = true;
  const keepAlive = !(destroyOnHidden ?? destroyOnClose) && everOpened.current;
  if ((!mounted && !keepAlive) || typeof document === 'undefined') return null; // server render: portal needs document.body

  const look = drawerLook({ visible, placement, size, width, height });
  const showClose = closable && closeIcon !== false && closeIcon !== null;

  const panel = (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal={mask || undefined}
      aria-labelledby={title ? titleId : undefined}
      tabIndex={-1}
      {...rest}
      {...slot('root', look.root, look.rootStyle)}
    >
      {(title || showClose || extra) && (
        <div {...slot('header', look.header)}>
          {showClose && (
            <button
              type="button"
              aria-label={locale.close}
              onClick={onClose}
              {...slot('close', look.close)}
            >
              {closeIcon === undefined || closeIcon === true ? <X className="size-4" /> : closeIcon}
            </button>
          )}
          <div id={titleId} {...slot('title', look.title)}>
            {title}
          </div>
          {extra && <div {...slot('extra', look.extra)}>{extra}</div>}
        </div>
      )}
      <div {...slot('body', look.body)}>{children}</div>
      {footer && <div {...slot('footer', look.footer)}>{footer}</div>}
    </div>
  );

  return createPortal(
    <div className={cx(!mounted && 'hidden')} style={{ position: 'fixed', inset: 0, zIndex, pointerEvents: mask ? undefined : 'none' }}>
      {mask && (
        <div
          aria-hidden="true"
          onClick={(e) => maskClosable && onClose?.(e)}
          {...slot('mask', look.mask)}
        />
      )}
      {drawerRender ? drawerRender(panel) : panel}
    </div>,
    document.body
  );
}
