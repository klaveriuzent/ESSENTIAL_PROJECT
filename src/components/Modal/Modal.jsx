import { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.jsx';
import { createRoot } from 'react-dom/client';
import { CircleAlert, CircleCheck, CircleX, Info, X } from '../../lib/icons.jsx';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useOverlay, usePresence } from '../../lib/overlay.js';
import Button from '../Button/Button.jsx';
import { ConfigContext, useComponentLocale } from '../ConfigProvider/context.js';
import { getDetachedIcons, useIcons } from '../ConfigProvider/icons.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert, CircleCheck, CircleX, Info, X };

const DEFAULT_LOCALE = { okText: 'OK', cancelText: 'Cancel', close: 'Close' };

// The default OK / Cancel buttons, handed to a footer render function as components. They read the
// modal's current button props from this context, so they keep the same identity between renders.
const FooterContext = createContext(null);
function OkBtn() {
  const f = useContext(FooterContext);
  return (
    <Button type={f.okType} loading={f.confirmLoading} {...f.okButtonProps} onClick={f.onOk}>
      {f.okText}
    </Button>
  );
}
function CancelBtn() {
  const f = useContext(FooterContext);
  return (
    <Button {...f.cancelButtonProps} onClick={f.onCancel}>
      {f.cancelText}
    </Button>
  );
}

/**
 * Dialog window.
 *
 * @param {boolean} open
 * @param {React.ReactNode} title
 * @param {(e) => void} onOk               OK button
 * @param {(e) => void} onCancel           Cancel button, the × button, the mask, and Esc
 * @param {React.ReactNode} okText
 * @param {React.ReactNode} cancelText
 * @param {'primary'|'default'|'dashed'|'text'|'link'} okType
 * @param {boolean} confirmLoading         spinner on the OK button
 * @param {React.ReactNode|null|Function} footer   custom footer; null hides it; a function
 *                                         (originNode, { OkBtn, CancelBtn }) => node gets the default
 *                                         buttons, as one node and as components, to rearrange or extend
 * @param {number|string} width
 * @param {boolean} centered               vertically centered
 * @param {boolean} closable               show the × button
 * @param {React.ReactNode|false} closeIcon   replaces the × icon; false / null hides the button
 * @param {boolean} maskClosable           clicking outside closes
 * @param {boolean} keyboard               Esc closes
 * @param {boolean} destroyOnHidden        unmount the content when closed (destroyOnClose also works)
 * @param {object} okButtonProps / cancelButtonProps   extra Button props
 * @param {() => void} afterClose          after the close animation
 * @param {(node) => React.ReactNode} modalRender   wraps the dialog panel (e.g. to make it draggable)
 * @param {'sectioned'|'classic'} variant  sectioned (default): title row with a line under it and the
 *                                         buttons in a grey footer band; classic: one plain white panel
 * @param {string} className / style       on the dialog panel (role="dialog"); id, aria-*, data-* too
 * @param {object} classNames / styles     class / style per part: root (the dialog panel), mask, wrapper
 *                                         (the scroll box around the panel), header, title, close, body,
 *                                         footer (parts carry data-slot="modal-<part>", the panel "modal")
 * Defaults for every Modal can come from <ConfigProvider components={{ Modal: {...} }}>.
 */
export default function Modal(props) {
  const {
  locale: localeProp,
  open = false,
  title,
  onOk,
  onCancel,
  okText: okTextProp,
  cancelText: cancelTextProp,
  okType = 'primary',
  confirmLoading = false,
  footer,
  width = 520,
  centered = false,
  closable = true,
  closeIcon,
  maskClosable = true,
  keyboard = true,
  destroyOnHidden,
  destroyOnClose,
  okButtonProps,
  cancelButtonProps,
  afterClose,
  modalRender,
  zIndex = 1000,
  variant = 'sectioned',
  className,
  style,
  classNames,
  styles,
  children,
  ...rest // id, aria-*, data-* reach the dialog panel
  } = useComponentProps('Modal', props);
  const slot = slots('modal', { className, style, classNames, styles });
  const locale = useComponentLocale('Modal', DEFAULT_LOCALE, localeProp);
  const { X } = useIcons(ICONS);
  const okText = okTextProp ?? locale.okText;
  const cancelText = cancelTextProp ?? locale.cancelText;
  const classic = variant === 'classic';
  const { mounted, visible } = usePresence(open);
  const panelRef = useRef(null);
  const titleId = useId();
  const everOpened = useRef(false);
  const prevMounted = useRef(mounted);
  useOverlay(open, { onEscape: onCancel, keyboard, panelRef });

  // afterClose fires once the close animation has finished.
  useEffect(() => {
    if (prevMounted.current && !mounted) afterClose?.();
    prevMounted.current = mounted;
  }, [mounted]); // eslint-disable-line react-hooks/exhaustive-deps

  if (mounted) everOpened.current = true;
  // Keep the content between openings unless asked to destroy it .
  const keepAlive = !(destroyOnHidden ?? destroyOnClose) && everOpened.current;
  if ((!mounted && !keepAlive) || typeof document === 'undefined') return null; // server render: portal needs document.body

  const showClose = closable && closeIcon !== false && closeIcon !== null;
  const footerValue = { okType, confirmLoading, okButtonProps, cancelButtonProps, onOk, onCancel, okText, cancelText };
  const defaultFooter = (
    <>
      <CancelBtn />
      <OkBtn />
    </>
  );
  const footerNode = typeof footer === 'function' ? footer(defaultFooter, { OkBtn, CancelBtn }) : footer === undefined ? defaultFooter : footer;
  const noFooter = footerNode === null || footerNode === false;

  const panel = (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      tabIndex={-1}
      {...rest}
      {...slot(
        'root',
        cx(
          'relative mx-auto rounded-lg bg-surface',
          centered && 'my-auto',
          'text-ink shadow-xl outline-none transition-[opacity,transform] duration-200 dark:bg-surface-dark dark:text-ink-dark',
          visible ? 'scale-100 opacity-100 starting:scale-95 starting:opacity-0' : 'scale-95 opacity-0'
        ),
        { width, maxWidth: '100%' }
      )}
    >
      {showClose && (
        <button
          type="button"
          aria-label={locale.close}
          onClick={onCancel}
          {...slot(
            'close',
            cx(
              'absolute flex cursor-pointer items-center justify-center text-ink/65 transition-colors hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark',
              classic ? 'top-3.5 right-3.5 size-7 rounded' : 'top-3 right-3 size-8 rounded-md'
            )
          )}
        >
          {closeIcon === undefined || closeIcon === true ? <X className="size-4" /> : closeIcon}
        </button>
      )}
      {title && (
        <div
          {...slot(
            'header',
            classic ? cx('pt-5 pb-2 pl-6', showClose ? 'pr-12' : 'pr-6') : cx('border-b border-line py-4 pl-6 dark:border-line-dark', showClose ? 'pr-14' : 'pr-6')
          )}
        >
          <div id={titleId} {...slot('title', 'text-base font-semibold')}>
            {title}
          </div>
        </div>
      )}
      <div
        {...slot(
          'body',
          cx(
            'text-sm leading-relaxed',
            !title && showClose ? (classic ? 'pr-12 pl-6' : 'pr-14 pl-6') : 'px-6',
            classic ? cx(title ? 'pt-3' : 'pt-6', noFooter ? 'pb-6' : 'pb-3') : cx(title ? 'pt-5' : 'pt-6', noFooter ? 'pb-6' : 'pb-5')
          )
        )}
      >
        {children}
      </div>
      {!noFooter && (
        <div
          {...slot(
            'footer',
            cx('flex justify-end gap-2', classic ? 'px-6 pt-2 pb-5' : 'rounded-b-lg border-t border-line bg-page px-6 py-3 dark:border-line-dark dark:bg-page-dark')
          )}
        >
          <FooterContext.Provider value={footerValue}>{footerNode}</FooterContext.Provider>
        </div>
      )}
    </div>
  );

  return createPortal(
    <div className={cx(!mounted && 'hidden')} style={{ position: 'fixed', inset: 0, zIndex }}>
      <div
        aria-hidden="true"
        {...slot('mask', cx('absolute inset-0 bg-black/45 transition-opacity duration-200', visible ? 'opacity-100 starting:opacity-0' : 'opacity-0'))}
      />
      <div
        // centered uses my-auto on the panel, not items-center: a tall panel then scrolls from its top
        // instead of overflowing above the scroll box where it cannot be reached
        {...slot('wrapper', cx('absolute inset-0 overflow-y-auto px-4', centered ? 'flex py-8' : 'pt-[100px] pb-8'))}
        onMouseDown={(e) => {
          // a press on the wrapper's own scrollbar is not a click on the mask
          const onScrollbar = e.nativeEvent.offsetX >= e.currentTarget.clientWidth;
          if (maskClosable && e.target === e.currentTarget && !onScrollbar) onCancel?.(e);
        }}
      >
        {modalRender ? modalRender(panel) : panel}
      </div>
    </div>,
    document.body
  );
}

// ---- Modal.confirm / info / success / warning / error -----------------------------------------

const TYPE_ICONS = { confirm: 'CircleAlert', warning: 'CircleAlert', info: 'Info', success: 'CircleCheck', error: 'CircleX' };
/** Tinted square behind the icon per type (classic: the icon alone, colored). */
const TYPE_TONES = {
  confirm: 'bg-warning/15 text-warning',
  warning: 'bg-warning/15 text-warning',
  info: 'bg-primary/10 text-primary-strong dark:text-primary-light',
  success: 'bg-success/10 text-success-strong dark:text-success-light',
  error: 'bg-danger/10 text-danger-strong dark:text-danger-light',
};
const TYPE_TEXT = { confirm: 'text-warning', warning: 'text-warning', info: 'text-primary dark:text-primary-light', success: 'text-success dark:text-success-light', error: 'text-danger dark:text-danger-light' };

function ConfirmDialog({ config, open, close }) {
  const [loading, setLoading] = useState(false);
  const icons = useIcons(ICONS);
  const { type, title, content, icon, okText = 'OK', cancelText = 'Cancel', okType, okButtonProps, onOk, onCancel, width = 416, variant } = config;
  const classic = variant === 'classic';
  const withCancel = type === 'confirm' || config.okCancel;
  const TypeIcon = icons[TYPE_ICONS[type]];
  const typeIcon = icon ?? (TypeIcon && <TypeIcon />);

  const ok = async () => {
    const result = onOk?.();
    if (result && typeof result.then === 'function') {
      setLoading(true);
      try {
        await result;
        close();
      } catch {
        setLoading(false); // a rejected promise keeps the dialog open
      }
    } else {
      close();
    }
  };
  const cancel = () => {
    onCancel?.();
    close();
  };

  return (
    <Modal
      open={open}
      width={width}
      closable={false}
      maskClosable={false}
      footer={
        <>
          {withCancel && <Button onClick={cancel}>{cancelText}</Button>}
          <Button type={okType ?? 'primary'} danger={config.okButtonDanger} loading={loading} {...okButtonProps} onClick={ok}>
            {okText}
          </Button>
        </>
      }
      onCancel={withCancel ? cancel : ok}
      afterClose={config.afterClose}
      variant={variant}
      className={config.className}
      style={config.style}
      classNames={config.classNames}
      styles={config.styles}
      destroyOnHidden
    >
      <div className={cx('flex', classic ? 'gap-3 pt-3' : 'gap-4')}>
        {classic ? (
          <span className={cx('mt-0.5 shrink-0 [&_svg]:size-[22px]', TYPE_TEXT[type])}>{typeIcon}</span>
        ) : (
          <span aria-hidden="true" className={cx('flex size-10 shrink-0 items-center justify-center rounded-lg [&_svg]:size-5', TYPE_TONES[type] ?? TYPE_TONES.info)}>
            {typeIcon}
          </span>
        )}
        <div className={cx('min-w-0', !classic && 'self-center')}>
          {title && <div className={cx('text-base font-semibold', content && (classic ? 'mb-2' : 'mb-1'))}>{title}</div>}
          <div className="text-ink/80 dark:text-ink-dark/80">{content}</div>
        </div>
      </div>
    </Modal>
  );
}

/** Opens a dialog without JSX. Returns { destroy, update }. */
function openStatic(type, config) {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  let current = { ...config, type };
  let open = true;

  const render = () =>
    root.render(
      // its own root, outside any ConfigProvider: carry the app's icon replacements over
      <ConfigContext.Provider value={{ icons: getDetachedIcons() ?? undefined }}>
        <ConfirmDialog config={{ ...current, afterClose: cleanup }} open={open} close={close} />
      </ConfigContext.Provider>
    );
  function close() {
    open = false;
    render();
  }
  function cleanup() {
    current.afterClose?.();
    setTimeout(() => {
      root.unmount();
      host.remove();
    });
  }
  render();

  return {
    destroy: close,
    update: (next) => {
      current = { ...current, ...(typeof next === 'function' ? next(current) : next) };
      render();
    },
  };
}

Modal.confirm = (config) => openStatic('confirm', config);
Modal.info = (config) => openStatic('info', config);
Modal.success = (config) => openStatic('success', config);
Modal.warning = (config) => openStatic('warning', config);
Modal.error = (config) => openStatic('error', config);
