import { createElement, useEffect, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, CircleX, Info, X } from '../../lib/icons.tsx';
import {
  ALERT_PARTS,
  alertBoxLook,
  alertCloseLook,
  alertDescriptionLook,
  alertIconLook,
  alertMessageLook,
  alertRootLook,
  alertSetup,
} from '@klaveriuzent/essential-ui-core/recipes/alert.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { useIcons } from '../ConfigProvider/icons.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert, CircleCheck, CircleX, Info, X };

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
  type,
  message,
  title,
  description,
  showIcon,
  icon,
  closable = false,
  closeIcon,
  onClose,
  afterClose,
  action,
  banner = false,
  variant,
  className,
  style,
  classNames,
  styles,
  ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Alert', props);
  const slot = slots('alert', { className, style, classNames, styles });
  const locale = useComponentLocale('Alert', DEFAULT_LOCALE, localeProp);
  const icons = useIcons(ICONS);
  const [closing, setClosing] = useState(false);
  const [closed, setClosed] = useState(false);
  const timer = useRef(null);
  // unmounted during the close animation: afterClose must not fire later
  useEffect(() => () => clearTimeout(timer.current), []);
  const s = alertSetup({ type, variant, banner, showIcon, description: !!description });
  const text = message ?? title;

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
  const box = alertBoxLook(s);

  return (
    <div role="alert" {...rest} {...slot('root', alertRootLook(closing))}>
      <div className={ALERT_PARTS.clip}>
        <div {...slot('box', box.className, box.style)}>
          {s.showIcon && <span {...slot('icon', alertIconLook(s))}>{icon ?? createElement(icons[s.t.icon])}</span>}
          <div {...slot('content', ALERT_PARTS.content)}>
            {text && <div {...slot('message', alertMessageLook(s))}>{text}</div>}
            {description && <div {...slot('description', alertDescriptionLook(s))}>{description}</div>}
          </div>
          {action && <div {...slot('action', ALERT_PARTS.action)}>{action}</div>}
          {closeIcon !== false && (closable || closeIcon) && (
            <button type="button" aria-label={locale.close} onClick={close} {...slot('close', alertCloseLook(s))}>
              {closeIcon ?? <icons.X />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
