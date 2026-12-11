import { Loader2 } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { BUTTON_PARTS, buttonLook } from '@klaveriuzent/essential-ui-core/recipes/button.js';
import { safeUrl } from '@klaveriuzent/essential-ui-core/url.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, MouseEvent, ReactNode } from 'react';
import type { ButtonShape, ButtonSize, ButtonThemeColor, ButtonType, ButtonVariant } from '@klaveriuzent/essential-ui-core/recipes/button.js';

export type { ButtonShape, ButtonSize, ButtonThemeColor, ButtonType, ButtonVariant };

/** Parts of a Button (classNames / styles keys; data-slot="button-<part>"). */
export type ButtonPart = 'root' | 'icon' | 'label' | 'spinner';

/** Attributes that reach the <button> (or the <a> with href). */
type ButtonElementAttributes = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'color' | 'onClick' | 'className' | 'style' | 'children'> &
  Pick<AnchorHTMLAttributes<HTMLAnchorElement>, 'target' | 'rel' | 'download' | 'hrefLang' | 'referrerPolicy'>;

export interface ButtonProps extends ButtonElementAttributes, PartProps<ButtonPart> {
  /** Button kind. @default 'default' */
  type?: ButtonType;
  /** Red version of the type. @default false */
  danger?: boolean;
  /** Look; filled = soft tinted background without a border. Wins over type when given */
  variant?: ButtonVariant;
  /** Color for variant, or any CSS color, e.g. '#7c3aed' */
  color?: ButtonThemeColor | (string & {});
  /** Button size. @default 'middle' */
  size?: ButtonSize;
  /** Icon before the text, e.g. icon={<Plus />} */
  icon?: ReactNode;
  /** Button shape. @default 'default' */
  shape?: ButtonShape;
  /** Show a spinner and block clicks. @default false */
  loading?: boolean;
  /** Makes the button unclickable. @default false */
  disabled?: boolean;
  /** Full width. @default false */
  block?: boolean;
  /** The type attribute of <button>. @default 'button' */
  htmlType?: 'button' | 'submit' | 'reset';
  /** Render as an <a> link */
  href?: string;
  /** Called when the button is clicked */
  onClick?: (event: MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => void;
  children?: ReactNode;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Loader2 };

/**
 * Button.
 *
 * @param {'primary'|'default'|'dashed'|'text'|'link'} type
 * @param {boolean} danger           red variant of the type
 * @param {'solid'|'outlined'|'dashed'|'filled'|'text'|'link'} variant   look; filled = soft tinted
 *                                   background without a border. Wins over `type` when given
 * @param {'default'|'primary'|'danger'|'success'|'warning'|string} color  color for `variant`, or any CSS
 *                                   color such as '#7c3aed' (also works with `type`)
 * @param {'large'|'middle'|'small'} size
 * @param {React.ReactNode} icon     e.g. icon={<Plus />}
 * @param {'default'|'circle'|'round'} shape
 * @param {boolean} loading          shows a spinner and blocks clicks
 * @param {boolean} block            full width
 * @param {'button'|'submit'|'reset'} htmlType
 * @param {string} href              renders a link instead of a button
 * @param {object} classNames / styles   class / style per part: root, icon, label, spinner
 *                                       (parts carry data-slot="button-<part>")
 * Defaults for every Button can come from <ConfigProvider components={{ Button: {...} }}>.
 */
export default function Button(props: ButtonProps) {
  const {
  type = 'default',
  danger = false,
  variant: variantProp,
  color: colorProp,
  size = 'middle',
  icon,
  shape = 'default',
  loading = false,
  disabled = false,
  block = false,
  htmlType = 'button',
  href,
  target,
  onClick,
  className,
  style,
  classNames,
  styles,
  children,
  ...rest // aria-label, title, data-*, ... reach the element
  } = useComponentProps('Button', props);
  const slot = slots('button', { className, style, classNames, styles });
  const { Loader2 } = useIcons(ICONS);
  const iconOnly = !!(icon || loading) && (children === undefined || children === null || children === '');
  const look = buttonLook({ type, danger, variant: variantProp, color: colorProp, size, shape, iconOnly, block, loading });
  const rootProps = slot('root', look.className, look.style);
  const hasLabel = children !== undefined && children !== null && children !== '' && children !== false;
  const content = (
    <>
      {loading ? (
        <span {...slot('spinner', BUTTON_PARTS.spinner)}>
          <Loader2 />
        </span>
      ) : (
        icon && <span {...slot('icon', BUTTON_PARTS.icon)}>{icon}</span>
      )}
      {hasLabel && <span {...slot('label', BUTTON_PARTS.label)}>{children}</span>}
    </>
  );

  // While loading, a click does nothing: preventDefault also stops a submit button from submitting
  // its form (mouse or Enter key) and a link from navigating. The button stays focusable.
  const handleClick = (e: MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => {
    if (loading) {
      e.preventDefault();
      return;
    }
    onClick?.(e);
  };

  if (href) {
    return (
      <a
        // the same attributes, on the link (its handlers get the <a> element)
        {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}
        href={disabled ? undefined : safeUrl(href)}
        target={target}
        // a new tab gets no handle back to this page, unless the app passes its own rel
        rel={rest.rel ?? (target === '_blank' ? 'noopener noreferrer' : undefined)}
        aria-disabled={disabled || undefined}
        aria-busy={loading || undefined}
        onClick={handleClick}
        {...rootProps}
      >
        {content}
      </a>
    );
  }
  return (
    <button {...rest} type={htmlType} disabled={disabled} aria-busy={loading || undefined} onClick={handleClick} {...rootProps}>
      {content}
    </button>
  );
}
