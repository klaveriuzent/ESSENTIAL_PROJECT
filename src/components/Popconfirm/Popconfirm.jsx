import { useState } from 'react';
import { CircleAlert } from '../../lib/icons.jsx';
import Button from '../Button/Button.jsx';
import { FloatingTrigger } from '../Popover/Popover.jsx';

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
 * @param {React.ReactNode} icon
 * @param {boolean} showCancel
 * @param {string} placement              default 'top'
 * @param {boolean} open / onOpenChange   controlled
 * @param {boolean} disabled              clicking the child does nothing
 */
export default function Popconfirm({
  title,
  description,
  onConfirm,
  onCancel,
  okText = 'OK',
  cancelText = 'Cancel',
  okType = 'primary',
  okButtonProps,
  cancelButtonProps,
  icon = <CircleAlert className="text-warning" />,
  showCancel = true,
  placement = 'top',
  open: openProp,
  onOpenChange,
  disabled = false,
  children,
}) {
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
      popup={
        <div className="max-w-80 rounded-lg bg-surface px-4 py-3 text-sm dark:bg-surface-dark">
          <div className="flex gap-2">
            <span className="mt-0.5 shrink-0 [&_svg]:size-4">{icon}</span>
            <div className="min-w-0">
              {title && <div className="font-semibold">{title}</div>}
              {description && <div className="mt-1 text-ink/75 dark:text-ink-dark/75">{description}</div>}
            </div>
          </div>
          <div className="mt-3 flex justify-end gap-2">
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
      panelClassName="rounded-lg border border-line bg-surface text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark"
      arrowClassName="border border-line bg-surface dark:border-line-dark dark:bg-surface-dark"
    >
      {children}
    </FloatingTrigger>
  );
}
