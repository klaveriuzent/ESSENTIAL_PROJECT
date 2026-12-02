import { Loader2 } from '../../lib/icons.jsx';
import { cx } from '../../lib/cx.js';
import { useControlled, useFieldProps } from '../Form/context.js';

/**
 * On/off switch. onChange receives (checked, event).
 *
 * @param {boolean} checked
 * @param {boolean} defaultChecked
 * @param {(checked: boolean, e) => void} onChange
 * @param {'default'|'small'} size
 * @param {boolean} loading
 * @param {React.ReactNode} checkedChildren    text inside when on
 * @param {React.ReactNode} unCheckedChildren  text inside when off
 */
export default function Switch({
  checked: checkedProp,
  defaultChecked = false,
  onChange,
  size = 'default',
  loading = false,
  disabled: disabledProp,
  checkedChildren,
  unCheckedChildren,
  id: idProp,
  className,
}) {
  const field = useFieldProps({ disabled: disabledProp, id: idProp });
  const [checked, setChecked] = useControlled(checkedProp, defaultChecked);
  const on = !!checked;
  const small = size === 'small';
  const blocked = field.disabled || loading;

  return (
    <button
      type="button"
      role="switch"
      id={field.id}
      aria-checked={on}
      disabled={blocked}
      onClick={(e) => {
        setChecked(!on);
        onChange?.(!on, e);
      }}
      className={cx(
        'relative inline-flex shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
        small ? 'h-4 min-w-7' : 'h-[22px] min-w-11',
        on ? 'bg-primary' : 'bg-black/25 dark:bg-white/25',
        className
      )}
    >
      <span
        className={cx(
          'block truncate text-xs text-white transition-[padding]',
          small ? 'leading-4' : 'leading-[22px]',
          on ? (small ? 'pr-5 pl-1.5' : 'pr-7 pl-2') : small ? 'pr-1.5 pl-5' : 'pr-2 pl-7'
        )}
      >
        {on ? checkedChildren : unCheckedChildren}
      </span>
      <span
        className={cx(
          'absolute top-0.5 flex items-center justify-center rounded-full bg-white shadow transition-all',
          small ? 'size-3' : 'size-[18px]',
          on ? (small ? 'left-[calc(100%-14px)]' : 'left-[calc(100%-20px)]') : 'left-0.5'
        )}
      >
        {loading && <Loader2 className={cx('animate-spin text-primary', small ? 'size-2.5' : 'size-3')} />}
      </span>
    </button>
  );
}
