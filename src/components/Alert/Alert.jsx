import { useEffect, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, CircleX, Info, X } from 'lucide-react';
import { cx } from '../../lib/cx.js';

const TYPES = {
  success: { box: 'border-success/30 bg-success/10', icon: <CircleCheck />, color: 'text-success' },
  info: { box: 'border-primary/30 bg-primary/10', icon: <Info />, color: 'text-primary' },
  warning: { box: 'border-warning/50 bg-warning/15', icon: <CircleAlert />, color: 'text-amber-600 dark:text-warning' },
  error: { box: 'border-danger/30 bg-danger/10', icon: <CircleX />, color: 'text-danger' },
};

/**
 * Message box for important information.
 *
 * @param {'success'|'info'|'warning'|'error'} type   default 'info' ('warning' when banner)
 * @param {React.ReactNode} message      main text (`title` also works)
 * @param {React.ReactNode} description  extra text below the message
 * @param {boolean} showIcon             default true when banner
 * @param {React.ReactNode} icon         custom icon
 * @param {boolean} closable             show a × button
 * @param {React.ReactNode} closeIcon
 * @param {(e) => void} onClose
 * @param {() => void} afterClose        after the hide animation
 * @param {React.ReactNode} action       content on the right, e.g. a button
 * @param {boolean} banner               full width bar without border radius, e.g. at the top of a page
 */
export default function Alert({
  type: typeProp,
  message,
  title,
  description,
  showIcon: showIconProp,
  icon,
  closable = false,
  closeIcon,
  onClose,
  afterClose,
  action,
  banner = false,
  className,
}) {
  const [closing, setClosing] = useState(false);
  const [closed, setClosed] = useState(false);
  const timer = useRef(null);
  // unmounted during the close animation: afterClose must not fire later
  useEffect(() => () => clearTimeout(timer.current), []);
  const type = typeProp ?? (banner ? 'warning' : 'info');
  const showIcon = showIconProp ?? banner;
  const t = TYPES[type] ?? TYPES.info;
  const text = message ?? title;
  const big = !!description;

  if (closed) return null;

  const close = (e) => {
    onClose?.(e);
    if (e?.defaultPrevented) return;
    setClosing(true);
    timer.current = setTimeout(() => {
      setClosed(true);
      afterClose?.();
    }, 200);
  };

  return (
    <div
      role="alert"
      className={cx(
        // grid-rows 1fr -> 0fr lets the box shrink smoothly when closed
        'grid transition-[grid-template-rows,opacity] duration-200',
        closing ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100',
        className
      )}
    >
      <div className="overflow-hidden">
        <div
          className={cx(
            'flex gap-3 text-sm text-ink dark:text-ink-dark',
            t.box,
            banner ? 'border-0 px-4 py-2' : cx('rounded-lg border', big ? 'px-5 py-4' : 'px-4 py-2'),
            big ? 'items-start' : 'items-center'
          )}
        >
          {showIcon && (
            <span className={cx('flex shrink-0', t.color, big ? 'mt-0.5 [&_svg]:size-6' : '[&_svg]:size-4')}>{icon ?? t.icon}</span>
          )}
          <div className="min-w-0 flex-1">
            {text && <div className={cx(big && 'mb-1 text-base font-medium')}>{text}</div>}
            {description && <div className="text-ink/75 dark:text-ink-dark/75">{description}</div>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
          {(closable || closeIcon) && (
            <button
              type="button"
              aria-label="Close"
              onClick={close}
              className="flex shrink-0 cursor-pointer items-center rounded text-ink/45 transition-colors hover:text-ink dark:text-ink-dark/45 dark:hover:text-ink-dark [&_svg]:size-4"
            >
              {closeIcon ?? <X />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
