import { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.jsx';
import { createRoot } from 'react-dom/client';
import { CircleAlert, CircleCheck, CircleX, Info, X } from '../../lib/icons.jsx';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { CONFIRM_ICONS, CONFIRM_WIDTH, MODAL_CLOSE_ICON, MODAL_Z_INDEX, confirmLook, modalLook } from '@klaveriuzent/essential-ui-core/recipes/modal.js';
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
  zIndex = MODAL_Z_INDEX,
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
  const look = modalLook({ visible, centered, variant, hasTitle: !!title, showClose, noFooter, width });

  const panel = (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      tabIndex={-1}
      {...rest}
      {...slot('root', look.root, look.rootStyle)}
    >
      {showClose && (
        <button
          type="button"
          aria-label={locale.close}
          onClick={onCancel}
          {...slot('close', look.close)}
        >
          {closeIcon === undefined || closeIcon === true ? <X className={MODAL_CLOSE_ICON} /> : closeIcon}
        </button>
      )}
      {title && (
        <div {...slot('header', look.header)}>
          <div id={titleId} {...slot('title', look.title)}>
            {title}
          </div>
        </div>
      )}
      <div {...slot('body', look.body)}>
        {children}
      </div>
      {!noFooter && (
        <div {...slot('footer', look.footer)}>
          <FooterContext.Provider value={footerValue}>{footerNode}</FooterContext.Provider>
        </div>
      )}
    </div>
  );

  return createPortal(
    <div className={cx(!mounted && 'hidden')} style={{ position: 'fixed', inset: 0, zIndex }}>
      <div
        aria-hidden="true"
        {...slot('mask', look.mask)}
      />
      <div
        {...slot('wrapper', look.wrapper)}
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

function ConfirmDialog({ config, open, close }) {
  const [loading, setLoading] = useState(false);
  const icons = useIcons(ICONS);
  const { type, title, content, icon, okText = 'OK', cancelText = 'Cancel', okType, okButtonProps, onOk, onCancel, width = CONFIRM_WIDTH, variant } = config;
  const look = confirmLook({ type, variant, hasContent: !!content });
  const withCancel = type === 'confirm' || config.okCancel;
  const TypeIcon = icons[CONFIRM_ICONS[type]];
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
      <div className={look.row}>
        <span aria-hidden={look.iconHidden ? 'true' : undefined} className={look.icon}>
          {typeIcon}
        </span>
        <div className={look.text}>
          {title && <div className={look.title}>{title}</div>}
          <div className={look.content}>{content}</div>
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
