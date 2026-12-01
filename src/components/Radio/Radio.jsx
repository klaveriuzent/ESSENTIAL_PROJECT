import { createContext, useContext, useId } from 'react';
import { cx } from '../../lib/cx.js';
import { FIELD_SIZES, fakeEvent, useControlled, useFieldProps } from '../Form/context.js';

const GroupContext = createContext(null);

const normalize = (o) => (typeof o === 'object' ? o : { label: String(o), value: o });

/**
 * Single radio. Normally used inside Radio.Group; on its own it is controlled with `checked` or
 * starts from `defaultChecked` (like a native radio, clicking it again does not uncheck it).
 */
export default function Radio({ value, checked: checkedProp, defaultChecked = false, disabled: disabledProp, onChange, className, children }) {
  const group = useContext(GroupContext);
  const { disabled } = useFieldProps({ disabled: disabledProp ?? group?.disabled });
  const [innerChecked, setChecked] = useControlled(group ? undefined : checkedProp, defaultChecked);
  const checked = group ? group.value === value : !!innerChecked;
  const select = (e) => {
    if (group) group.select(value);
    else setChecked(true);
    onChange?.(e);
  };

  if (group?.optionType === 'button') {
    const s = FIELD_SIZES[group.size];
    const solid = group.buttonStyle === 'solid';
    return (
      <label
        className={cx(
          'relative -ml-px inline-flex items-center border px-4 transition-colors select-none first:ml-0 first:rounded-l-md last:rounded-r-md',
          s.h,
          s.text,
          disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
          checked
            ? solid
              ? 'z-10 border-primary bg-primary text-white'
              : 'z-10 border-primary bg-surface text-primary dark:bg-surface-dark'
            : 'border-line bg-surface text-ink hover:text-primary dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
          'has-focus-visible:ring-2 has-focus-visible:ring-primary/30',
          className
        )}
      >
        <input type="radio" name={group.name} value={value} checked={checked} disabled={disabled} onChange={select} className="sr-only" />
        {children}
      </label>
    );
  }

  return (
    <label className={cx('inline-flex items-center gap-2 select-none', disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer', className)}>
      <input
        type="radio"
        name={group?.name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={select}
        className="size-4 shrink-0 cursor-pointer accent-primary disabled:cursor-not-allowed"
      />
      {children !== undefined && <span>{children}</span>}
    </label>
  );
}

/**
 * Group of radios. onChange receives an event: e.target.value is the chosen value.
 *
 * @param {(string|{label, value, disabled?})[]} options
 * @param {any} value
 * @param {any} defaultValue
 * @param {(e) => void} onChange
 * @param {'default'|'button'} optionType     'button' shows segmented buttons
 * @param {'outline'|'solid'} buttonStyle
 */
function Group({
  options,
  value: valueProp,
  defaultValue,
  onChange,
  optionType = 'default',
  buttonStyle = 'outline',
  size: sizeProp,
  disabled: disabledProp,
  name,
  id: idProp,
  className,
  children,
}) {
  const { size, disabled, id } = useFieldProps({ size: sizeProp, disabled: disabledProp, id: idProp });
  const [value, setValue] = useControlled(valueProp, defaultValue);
  const autoName = useId();

  const select = (v) => {
    setValue(v);
    onChange?.(fakeEvent(v, name));
  };

  return (
    <GroupContext.Provider value={{ value, select, disabled, optionType, buttonStyle, size, name: name ?? autoName }}>
      <div id={id} role="radiogroup" className={cx('isolate', optionType === 'button' ? 'inline-flex' : 'flex flex-wrap gap-x-4 gap-y-2', className)}>
        {options?.map((o) => {
          const opt = normalize(o);
          return (
            <Radio key={String(opt.value)} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </Radio>
          );
        })}
        {children}
      </div>
    </GroupContext.Provider>
  );
}

/** Radio.Button: a radio shown as a segmented button. */
function RadioButton(props) {
  return <Radio {...props} />;
}

Radio.Group = Group;
Radio.Button = RadioButton;
