import { createElement, useEffect, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, CircleX, Info, X } from '../../lib/icons.jsx';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { useIcons } from '../ConfigProvider/icons.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert, CircleCheck, CircleX, Info, X };

// icon: built-in icon name; box: default look; solid: full-color look (text color included); strip: accent stripe color
const TYPES = {
  success: { box: 'border-success/30 bg-success/10', solid: 'bg-success text-white', strip: 'var(--color-success)', icon: 'CircleCheck', color: 'text-success dark:text-success-light' },
  info: { box: 'border-primary/30 bg-primary/10', solid: 'bg-primary text-white', strip: 'var(--color-primary)', icon: 'Info', color: 'text-primary dark:text-primary-light' },
  warning: { box: 'border-warning/50 bg-warning/15', solid: 'bg-warning text-ink', strip: 'var(--color-warning)', icon: 'CircleAlert', color: 'text-amber-600 dark:text-warning' },
  error: { box: 'border-danger/30 bg-danger/10', solid: 'bg-danger text-white', strip: 'var(--color-danger)', icon: 'CircleX', color: 'text-danger dark:text-danger-light' },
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
 * @param {React.ReactNode|false} closeIcon   false hides the × button even when closable
 * @param {(e) => void} onClose
 * @param {() => void} afterClose        after the hide animation
 * @param {React.ReactNode} action       content on the right, e.g. a button
 * @param {boolean} banner               full width bar without border radius, e.g. at the top of a page
 * @param {'accent'|'soft'|'solid'} variant   look: accent (default) = white box with a thick colored
 *                                       stripe on the left; soft = tinted box with a thin border (default for
 *                                       banner); solid = full-color box with light text
 * @param {object} classNames / styles   class / style per part: root, box, icon, content, message, description,
 *                                       action, close (parts carry data-slot="alert-<part>")
 * Defaults for every Alert can come from <ConfigProvider components={{ Alert: {...} }}>.
 */
const DEFAULT_LOCALE = { close: 'Close' };

export default function Alert(props) {
  const {
  locale: localeProp,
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
  variant: variantProp,
  className,
  style,
  classNames,
  styles,
  ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Alert', props);
  const slot = slots('alert', { className, style, classNames, styles });
  const locale = useComponentLocale('Alert', DEFAULT_LOCALE, localeProp);
  const icons = useIcons(ICONS);
  const variant = variantProp ?? (banner ? 'soft' : 'accent');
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
  const solid = variant === 'solid';
  const accent = variant === 'accent';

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
      {...rest}
      {...slot(
        'root',
        cx(
          // grid-rows 1fr -> 0fr lets the box shrink smoothly when closed
          'grid transition-[grid-template-rows,opacity] duration-200',
          closing ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
        )
      )}
    >
      <div className="overflow-hidden">
        <div
          {...slot(
            'box',
            cx(
              'flex gap-3 text-sm',
              solid ? t.solid : 'text-ink dark:text-ink-dark',
              solid
                ? 'border-transparent'
                : accent
                  ? 'border-line bg-surface shadow-sm dark:border-line-dark dark:bg-surface-dark'
                  : t.box,
              banner ? 'border-0 px-4 py-2' : cx('rounded-lg border', big ? 'px-5 py-4' : 'px-4 py-2'),
              accent && 'border-l-4',
              big ? 'items-start' : 'items-center'
            ),
            accent ? { borderLeftColor: t.strip } : undefined
          )}
        >
          {showIcon && (
            <span {...slot('icon', cx('flex shrink-0', !solid && t.color, big ? 'mt-0.5 [&_svg]:size-6' : '[&_svg]:size-4'))}>{icon ?? createElement(icons[t.icon])}</span>
          )}
          <div {...slot('content', 'min-w-0 flex-1')}>
            {text && <div {...slot('message', cx(big && 'mb-1 text-base font-medium'))}>{text}</div>}
            {description && <div {...slot('description', solid ? 'opacity-85' : 'text-ink/75 dark:text-ink-dark/75')}>{description}</div>}
          </div>
          {action && <div {...slot('action', 'shrink-0')}>{action}</div>}
          {closeIcon !== false && (closable || closeIcon) && (
            <button
              type="button"
              aria-label={locale.close}
              onClick={close}
              {...slot(
                'close',
                cx(
                  'flex shrink-0 cursor-pointer items-center rounded transition-colors [&_svg]:size-4',
                  solid ? 'opacity-70 hover:opacity-100' : 'text-ink/65 hover:text-ink dark:text-ink-dark/65 dark:hover:text-ink-dark'
                )
              )}
            >
              {closeIcon ?? <icons.X />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
