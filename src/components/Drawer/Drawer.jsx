import { useEffect, useId, useRef } from 'react';
import { createPortal } from '../ConfigProvider/portal.jsx';
import { X } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx } from '../../lib/cx.js';
import { useOverlay, usePresence } from '../../lib/overlay.js';
import { useComponentLocale } from '../ConfigProvider/context.js';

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
 * @param {boolean} mask
 * @param {boolean} maskClosable
 * @param {boolean} keyboard                Esc closes
 * @param {boolean} destroyOnHidden         unmount the content when closed (destroyOnClose also works)
 * @param {(open: boolean) => void} afterOpenChange
 */
export default function Drawer({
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
  mask = true,
  maskClosable = true,
  keyboard = true,
  destroyOnHidden,
  destroyOnClose,
  afterOpenChange,
  zIndex = 1000,
  className,
  children,
}) {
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

  return createPortal(
    <div className={cx(!mounted && 'hidden')} style={{ position: 'fixed', inset: 0, zIndex, pointerEvents: mask ? undefined : 'none' }}>
      {mask && (
        <div
          aria-hidden="true"
          onClick={(e) => maskClosable && onClose?.(e)}
          className={cx('absolute inset-0 bg-black/45 transition-opacity duration-300', visible ? 'opacity-100 starting:opacity-0' : 'opacity-0')}
        />
      )}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal={mask || undefined}
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        style={{ ...sizeStyle, pointerEvents: 'auto' }}
        className={cx(
          'absolute flex flex-col bg-surface text-ink shadow-2xl outline-none transition-transform duration-300 ease-out dark:bg-surface-dark dark:text-ink-dark',
          p.panel,
          visible ? cx('translate-x-0 translate-y-0', p.start) : p.hidden,
          className
        )}
      >
        {(title || closable || extra) && (
          <div className="flex shrink-0 items-center gap-3 border-b border-line px-6 py-4 dark:border-line-dark">
            {closable && (
              <button
                type="button"
                aria-label={locale.close}
                onClick={onClose}
                className="-ml-1.5 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded text-ink/65 transition-colors hover:bg-black/5 hover:text-ink dark:hover:text-ink-dark dark:text-ink-dark/65 dark:hover:bg-white/10"
              >
                <X className="size-4" />
              </button>
            )}
            <div id={titleId} className="min-w-0 flex-1 truncate text-base font-semibold">
              {title}
            </div>
            {extra && <div className="flex shrink-0 items-center gap-2">{extra}</div>}
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-auto p-6 text-sm">{children}</div>
        {footer && <div className="shrink-0 border-t border-line px-6 py-3 dark:border-line-dark">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}
