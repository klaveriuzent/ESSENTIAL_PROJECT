import { useState } from 'react';
import { CircleAlert } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import Button from '../Button/Button.jsx';
import { FloatingTrigger, bubbleProps, bubbleSlots } from '../Popover/Popover.jsx';
import { useComponentProps } from '../ConfigProvider/componentProps.js';
import { useComponentLocale } from '../ConfigProvider/context.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert };

const DEFAULT_LOCALE = { okText: 'OK', cancelText: 'Cancel' };

/**
 * Small confirmation bubble next to a button. Opens on click.
 *
 * @param {React.ReactNode} title
 * @param {React.ReactNode} description
 * @param {(e) => void | Promise} onConfirm   a returned Promise shows a spinner on OK until it settles
 * @param {(e) => void} onCancel
 * @param {React.ReactNode} okText / cancelText
 * @param {'primary'|'default'|'dashed'|'text'|'link'} okType
 * @param {object} okButtonProps / cancelButtonProps
 * @param {React.ReactNode} icon       shown in a tinted square (red when the OK button is danger)
 * @param {boolean} showCancel
 * @param {string} placement              default 'top'
 * @param {boolean} open / onOpenChange   controlled
 * @param {boolean} disabled              clicking the child does nothing
 * @param {boolean} arrow                 default true
 * @param {object} classNames / styles    class / style per part: root (the bubble), arrow, body, icon,
 *                                        title, description, buttons (parts carry data-slot="popconfirm-<part>"); popup = root
 * Defaults for every Popconfirm can come from <ConfigProvider components={{ Popconfirm: {...} }}>.
 */
export default function Popconfirm(props) {
  const {
  locale: localeProp,
  title,
  description,
  onConfirm,
  onCancel,
  okText: okTextProp,
  cancelText: cancelTextProp,
  okType = 'primary',
  okButtonProps,
  cancelButtonProps,
  icon: iconProp,
  showCancel = true,
  placement = 'top',
  open: openProp,
  onOpenChange,
  disabled = false,
  arrow = true,
  className,
  style,
  classNames,
  styles,
  popupClassName,
  popupStyle,
  children,
  ...rest // id, aria-*, data-* reach the bubble
  } = useComponentProps('Popconfirm', props);
  const slot = bubbleSlots('popconfirm', { className, style, classNames, styles, popupClassName, popupStyle });
  const { CircleAlert } = useIcons(ICONS);
  const icon = iconProp === undefined ? <CircleAlert /> : iconProp;
  const locale = useComponentLocale('Popconfirm', DEFAULT_LOCALE, localeProp);
  const okText = okTextProp ?? locale.okText;
  const cancelText = cancelTextProp ?? locale.cancelText;
  const [innerOpen, setInnerOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const open = openProp ?? innerOpen;

  const setOpen = (next) => {
    if (openProp === undefined) setInnerOpen(next);
    onOpenChange?.(next);
  };

  const confirm = async (e) => {
    const result = onConfirm?.(e);
    if (result && typeof result.then === 'function') {
      setLoading(true);
      try {
        await result;
        setOpen(false);
      } catch {
        // a rejected promise keeps the bubble open
      } finally {
        setLoading(false);
      }
    } else {
      setOpen(false);
    }
  };
  const cancel = (e) => {
    onCancel?.(e);
    setOpen(false);
  };

  return (
    <FloatingTrigger
      trigger="click"
      placement={placement}
      open={open}
      onOpenChange={setOpen}
      disabled={disabled}
      role="alertdialog"
      zIndex={1060}
      autoFocusPanel
      arrow={arrow}
      // the content box takes the bubble's background and corners, so it covers the inner half of the arrow
      contentClassName="relative rounded-[inherit] bg-inherit"
      popup={
        <div {...slot('body', 'p-3')}>
          <div className="flex gap-3">
            {icon && (
              <span
                aria-hidden="true"
                {...slot(
                  'icon',
                  cx(
                    'flex size-8 shrink-0 items-center justify-center rounded-md [&_svg]:size-4',
                    okButtonProps?.danger ? 'bg-danger/10 text-danger-strong dark:text-danger-light' : 'bg-warning/15 text-warning'
                  )
                )}
              >
                {icon}
              </span>
            )}
            <div className="min-w-0 self-center">
              {title && <div {...slot('title', 'font-semibold')}>{title}</div>}
              {description && <div {...slot('description', 'mt-0.5 text-ink/70 dark:text-ink-dark/70')}>{description}</div>}
            </div>
          </div>
          <div {...slot('buttons', 'mt-3 flex justify-end gap-2 border-t border-line pt-3 dark:border-line-dark')}>
            {showCancel && (
              <Button size="small" {...cancelButtonProps} onClick={cancel}>
                {cancelText}
              </Button>
            )}
            <Button size="small" type={okType} loading={loading} {...okButtonProps} onClick={confirm}>
              {okText}
            </Button>
          </div>
        </div>
      }
      {...bubbleProps(
        slot,
        'max-w-80 min-w-60 rounded-lg border border-line bg-surface text-sm text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
        'border border-line bg-inherit dark:border-line-dark',
        rest
      )}
    >
      {children}
    </FloatingTrigger>
  );
}
