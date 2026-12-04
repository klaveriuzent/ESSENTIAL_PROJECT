import { createContext, useContext, useEffect, useRef } from 'react';
import ChoiceBox from '../../lib/choiceBox.jsx';
import { cx } from '../../lib/cx.js';
import { nameProps, useControlled, useFieldProps } from '../Form/context.js';

const GroupContext = createContext(null);

const normalize = (o) => (typeof o === 'object' ? o : { label: String(o), value: o });

/**
 * Checkbox. onChange receives the native event: e.target.checked.
 *
 * @param {boolean} checked
 * @param {boolean} defaultChecked
 * @param {boolean} indeterminate  "partly checked" look, e.g. for a select-all box
 * @param {(e) => void} onChange
 */
export default function Checkbox({
  checked: checkedProp,
  defaultChecked = false,
  indeterminate = false,
  disabled: disabledProp,
  onChange,
  value,
  id: idProp,
  className,
  children,
  ...rest
}) {
  const group = useContext(GroupContext);
  const field = useFieldProps({ disabled: disabledProp ?? group?.disabled, id: idProp });
  // Inside a group, Form.Item's id belongs to the group, not to every checkbox in it.
  const id = group ? idProp : field.id;
  const [innerChecked, setChecked] = useControlled(group ? undefined : checkedProp, defaultChecked);
  const checked = group ? group.value.includes(value) : !!innerChecked;
  const ref = useRef(null);

  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);

  return (
    <label
      className={cx(
        'inline-flex items-center gap-2 select-none',
        field.disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
        className
      )}
    >
      <ChoiceBox
        ref={ref}
        type="checkbox"
        id={id}
        value={value}
        checked={checked}
        disabled={field.disabled}
        aria-invalid={field.status === 'error' || undefined}
        onChange={(e) => {
          if (group) group.toggle(value);
          else setChecked(e.target.checked);
          onChange?.(e);
        }}
        {...rest}
      />
      {children !== undefined && <span>{children}</span>}
    </label>
  );
}

/**
 * Group of checkboxes. onChange receives the array of checked values.
 *
 * @param {(string|{label, value, disabled?})[]} options
 * @param {any[]} value
 * @param {any[]} defaultValue
 * @param {(checkedValues: any[]) => void} onChange
 */
function Group({ options = [], value: valueProp, defaultValue = [], onChange, disabled: disabledProp, id: idProp, className, children, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby }) {
  const { disabled, id, labelId } = useFieldProps({ disabled: disabledProp, id: idProp });
  const [value, setValue] = useControlled(valueProp, defaultValue);
  const list = value ?? [];
  const order = options.map((o) => normalize(o).value);

  const toggle = (v) => {
    const next = list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
    // keep the options' order
    next.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    setValue(next);
    onChange?.(next);
  };

  return (
    <GroupContext.Provider value={{ value: list, toggle, disabled }}>
      <div id={id} role="group" {...nameProps(ariaLabel, ariaLabelledby, labelId)} className={cx('flex flex-wrap gap-x-4 gap-y-2', className)}>
        {options.map((o) => {
          const opt = normalize(o);
          return (
            <Checkbox key={String(opt.value)} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </Checkbox>
          );
        })}
        {children}
      </div>
    </GroupContext.Provider>
  );
}

Checkbox.Group = Group;
