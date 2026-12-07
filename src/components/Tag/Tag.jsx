import { useState } from 'react';
import { X } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { TAG_PARTS, checkableTagLook, tagDotLook, tagLook } from '@klaveriuzent/essential-ui-core/recipes/tag.js';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { X };

/**
 * Small label for status, category or keywords.
 *
 * @param {string} color          preset ('success' | 'processing' | 'error' | 'warning' | 'default' | theme color |
 *                                'blue' | 'geekblue' | 'cyan' | 'green' | 'lime' | 'yellow' | 'gold' | 'orange' | 'volcano' |
 *                                'red' | 'magenta' | 'purple' | 'gray')
 *                                or any CSS color (solid background; dark text on light hex colors)
 * @param {React.ReactNode} icon  icon before the text
 * @param {'filled'|'outlined'|'solid'|'dot'} variant   look (default filled); filled / outlined / solid (tinted
 *                                without a border / tinted with one / full color), dot: a colored dot before
 *                                plain text, no box, light enough for busy tables
 * @param {boolean} bordered      older prop (true = outlined, false = filled); variant wins when both are given
 * @param {boolean} closable      show a × button
 * @param {React.ReactNode} closeIcon
 * @param {(e) => void} onClose   call e.preventDefault() to keep the tag visible
 * @param {'default'|'round'} shape  round = pill-shaped corners
 * @param {object} classNames / styles   class / style per part: root, dot, icon, label, close
 *                                       (parts carry data-slot="tag-<part>")
 * Defaults for every Tag can come from <ConfigProvider components={{ Tag: {...} }}>.
 */
const DEFAULT_LOCALE = { close: 'Close' };

export default function Tag(props) {
  const {
    locale: localeProp,
    color = 'default',
    variant: variantProp,
    icon,
    bordered,
    closable = false,
    closeIcon,
    onClose,
    shape = 'default',
    className,
    style,
    classNames,
    styles,
    children,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Tag', props);
  const slot = slots('tag', { className, style, classNames, styles });
  const { X } = useIcons(ICONS);
  const locale = useComponentLocale('Tag', DEFAULT_LOCALE, localeProp);
  const [visible, setVisible] = useState(true);
  if (!visible) return null;

  const look = tagLook({ color, variant: variantProp, bordered, shape });
  const variant = look.variant;
  const close = (e) => {
    e.stopPropagation();
    onClose?.(e);
    if (!e.defaultPrevented) setVisible(false);
  };
  const dot = variant === 'dot' ? tagDotLook(color) : null;

  return (
    // Border color and fill are separate classes, so 'border-transparent' never fights a preset border color.
    <span {...rest} {...slot('root', look.className, look.style)}>
      {dot && <span aria-hidden="true" {...slot('dot', dot.className, dot.style)} />}
      {icon && <span {...slot('icon', TAG_PARTS.icon)}>{icon}</span>}
      {children !== undefined && children !== null && <span {...slot('label', TAG_PARTS.label)}>{children}</span>}
      {(closable || closeIcon) && (
        <button type="button" aria-label={locale.close} onClick={close} {...slot('close', TAG_PARTS.close)}>
          {closeIcon ?? <X />}
        </button>
      )}
    </span>
  );
}

/**
 * Tag that toggles on click, e.g. for category filters.
 *
 * @param {boolean} checked
 * @param {(checked: boolean) => void} onChange
 * @param {'default'|'round'} shape
 * @param {object} classNames / styles   class / style per part: root, icon (data-slot="tag-checkable", "tag-checkable-icon")
 * Defaults can come from <ConfigProvider components={{ 'Tag.CheckableTag': {...} }}>.
 */
function CheckableTag(props) {
  const { checked = false, onChange, icon, shape = 'default', className, style, classNames, styles, children, ...rest } = useComponentProps('Tag.CheckableTag', props);
  const slot = slots('tag-checkable', { className, style, classNames, styles });
  return (
    <span
      {...rest}
      role="checkbox"
      aria-checked={checked}
      tabIndex={0}
      onClick={() => onChange?.(!checked)}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          onChange?.(!checked);
        }
      }}
      {...slot('root', checkableTagLook({ checked, shape }))}
    >
      {icon && <span {...slot('icon', TAG_PARTS.icon)}>{icon}</span>}
      {children}
    </span>
  );
}

Tag.CheckableTag = CheckableTag;
