import { createContext, useContext, useId } from 'react';
import ChoiceBox from '../../lib/choiceBox.jsx';
import { cx } from '../../lib/cx.js';
import { FIELD_SIZES, fakeEvent, nameProps, useControlled, useFieldProps } from '../Form/context.js';

const GroupContext = createContext(null);

// button radios sit inside a track with 2px padding, so each one is 4px lower than a field of that size
const SEGMENT_H = { small: 'h-5', middle: 'h-7', large: 'h-9' };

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
    const s = FIELD_SIZES[group.size] ?? FIELD_SIZES.middle;
    const solid = group.buttonStyle === 'solid';
    // segmented: options share one grey track; the chosen one is a raised white (or primary) segment
    return (
      <label
        className={cx(
          'relative inline-flex items-center rounded-md px-3 transition-colors select-none',
          SEGMENT_H[group.size] ?? SEGMENT_H.middle,
          s.text,
          disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
          checked
            ? solid
              ? 'bg-primary font-medium text-white shadow-sm'
              : 'bg-surface font-medium text-ink shadow-sm ring-1 ring-black/5 dark:bg-surface-dark dark:text-ink-dark dark:ring-white/10'
            : 'text-ink/65 hover:text-ink dark:text-ink-dark/65 dark:hover:text-ink-dark',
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
      <ChoiceBox type="radio" name={group?.name} value={value} checked={checked} disabled={disabled} onChange={select} />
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
 * @param {'default'|'button'} optionType     'button' shows the options as segments of one grey track
 * @param {'outline'|'solid'} buttonStyle      chosen segment: raised white (outline) or primary (solid)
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
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
}) {
  const { size, disabled, id, labelId } = useFieldProps({ size: sizeProp, disabled: disabledProp, id: idProp });
  const [value, setValue] = useControlled(valueProp, defaultValue);
  const autoName = useId();

  const select = (v) => {
    setValue(v);
    onChange?.(fakeEvent(v, name));
  };

  return (
    <GroupContext.Provider value={{ value, select, disabled, optionType, buttonStyle, size, name: name ?? autoName }}>
      <div id={id} role="radiogroup" {...nameProps(ariaLabel, ariaLabelledby, labelId)} className={cx('isolate', optionType === 'button' ? 'inline-flex gap-0.5 rounded-lg bg-page p-0.5 dark:bg-white/5' : 'flex flex-wrap gap-x-4 gap-y-2', className)}>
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
