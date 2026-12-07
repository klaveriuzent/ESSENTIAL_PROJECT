import { Check, Loader2 } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useControlled, useFieldPreset, useFieldProps } from '../Form/context.js';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, Loader2 };

const DEFAULT_LOCALE = { on: 'On', off: 'Off' };

/**
 * On/off switch. onChange receives (checked, event).
 *
 * @param {boolean} checked
 * @param {boolean} defaultChecked
 * @param {(checked: boolean, e) => void} onChange
 * @param {'default'|'small'} size
 * @param {boolean} loading
 * @param {React.ReactNode} checkedChildren    text inside when on (segmented: the right label, default 'On')
 * @param {React.ReactNode} unCheckedChildren  text inside when off (segmented: the left label, default 'Off')
 * @param {'pill'|'segmented'} variant          pill (default): sliding knob; segmented: both labels side by
 *                                             side in a small box, the current one filled (e.g. ID / EN, Off / On)
 * @param {object} classNames / styles          class / style per part: root (the button, which is also the
 *                                             track), label (checkedChildren / unCheckedChildren), thumb (the
 *                                             knob); segmented: option (each side)
 * Other props (aria-*, data-*, title, ...) reach the root button. Defaults for every Switch can come from
 * <ConfigProvider components={{ Switch: {...} }}>.
 */
export default function Switch(props) {
  const {
    locale: localeProp,
    checked: checkedProp,
    defaultChecked = false,
    onChange,
    size = 'default',
    loading = false,
    disabled: _disabled,
    checkedChildren,
    unCheckedChildren,
    variant = 'pill',
    id: idProp,
    className,
    style,
    classNames,
    styles,
    'aria-label': ariaLabel,
    ...rest
  } = useComponentProps('Switch', props);
  const { Check, Loader2 } = useIcons(ICONS);
  const locale = useComponentLocale('Switch', DEFAULT_LOCALE, localeProp);
  const preset = useFieldPreset('Switch');
  const field = useFieldProps({ disabled: props.disabled, id: idProp, preset });
  const slot = slots('switch', { className, style, classNames, styles });
  const [checked, setChecked] = useControlled(checkedProp, defaultChecked);
  const on = !!checked;
  const small = size === 'small';
  const blocked = field.disabled || loading;
  const toggle = (e) => {
    setChecked(!on);
    onChange?.(!on, e);
  };

  if (variant === 'segmented') {
    // one switch button showing both states; the current side is filled with the primary color
    const side = (active, label) => (
      <span
        {...slot(
          'option',
          cx(
            'flex items-center justify-center gap-1 rounded transition-colors',
            small ? 'min-w-6 px-1.5 py-px' : 'min-w-8 px-2 py-1',
            active ? 'bg-primary text-white' : 'text-ink/65 dark:text-ink-dark/65'
          )
        )}
      >
        {active && loading ? <Loader2 className="size-3 animate-spin" /> : label}
      </span>
    );
    return (
      <button
        {...rest}
        type="button"
        role="switch"
        aria-label={ariaLabel}
        id={field.id}
        aria-checked={on}
        aria-busy={loading || undefined}
        disabled={blocked}
        onClick={toggle}
        {...slot(
          'root',
          cx(
            'inline-flex shrink-0 cursor-pointer rounded-md border border-line bg-surface p-0.5 text-xs font-medium select-none dark:border-line-dark dark:bg-surface-dark',
            'focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
            'enabled:hover:border-primary/50'
          )
        )}
      >
        {side(!on, unCheckedChildren ?? locale.off)}
        {side(on, checkedChildren ?? locale.on)}
      </button>
    );
  }

  return (
    <button
      {...rest}
      type="button"
      role="switch"
      aria-label={ariaLabel}
      id={field.id}
      aria-checked={on}
      aria-busy={loading || undefined}
      disabled={blocked}
      onClick={toggle}
      {...slot(
        'root',
        cx(
          'relative inline-flex shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
          small ? 'h-4 min-w-7' : 'h-6 min-w-11',
          on ? 'bg-primary' : 'bg-black/20 dark:bg-white/25'
        )
      )}
    >
      <span
        {...slot(
          'label',
          cx(
            'block truncate text-xs text-white transition-[padding]',
            small ? 'leading-4' : 'leading-6',
            on ? (small ? 'pr-5 pl-1.5' : 'pr-8 pl-2.5') : small ? 'pr-1.5 pl-5' : 'pr-2.5 pl-8'
          )
        )}
      >
        {on ? checkedChildren : unCheckedChildren}
      </span>
      <span
        {...slot(
          'thumb',
          cx(
            'absolute top-0.5 flex items-center justify-center rounded-full bg-white shadow transition-all',
            small ? 'size-3' : 'size-5',
            on ? (small ? 'left-[calc(100%-14px)]' : 'left-[calc(100%-22px)]') : 'left-0.5'
          )
        )}
      >
        {/* the knob carries the state too: a check when on, so it does not rely on color alone */}
        {loading ? (
          <Loader2 className={cx('animate-spin text-primary', small ? 'size-2.5' : 'size-3')} />
        ) : (
          on && !small && <Check strokeWidth={3.5} className="size-3 text-primary" />
        )}
      </span>
    </button>
  );
}
