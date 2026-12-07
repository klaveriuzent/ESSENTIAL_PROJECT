import { createContext, useContext, useId } from 'react';
import ChoiceBox from '../../lib/choiceBox.jsx';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { FIELD_SIZES, fakeEvent, nameProps, useControlled, useFieldPreset, useFieldProps } from '../Form/context.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

const GroupContext = createContext(null);

// button radios sit inside a track with 2px padding, so each one is 4px lower than a field of that size
const SEGMENT_H = { small: 'h-5', middle: 'h-7', large: 'h-9' };

const normalize = (o) => (typeof o === 'object' ? o : { label: String(o), value: o });

/**
 * Single radio. Normally used inside Radio.Group; on its own it is controlled with `checked` or
 * starts from `defaultChecked` (like a native radio, clicking it again does not uncheck it).
 *
 * @param {object} classNames / styles   class / style per part: root (the <label>), control (the circle, a
 *                                       native input), indicator (the dot), label (the text). As a button
 *                                       (optionType 'button') the text sits in the root and the input is hidden.
 * Other props (aria-*, data-*, ...) reach the native <input>; className / style go to the root.
 * Defaults for every Radio can come from <ConfigProvider components={{ Radio: {...} }}>.
 */
export default function Radio(props) {
  const { value, checked: checkedProp, defaultChecked = false, disabled: _disabled, onChange, className, style, classNames, styles, children, ...rest } = useComponentProps('Radio', props);
  const group = useContext(GroupContext);
  const preset = useFieldPreset('Radio');
  const { disabled } = useFieldProps({ disabled: props.disabled ?? group?.disabled, preset });
  const [innerChecked, setChecked] = useControlled(group ? undefined : checkedProp, defaultChecked);
  const checked = group ? group.value === value : !!innerChecked;
  // the group's classNames.item / styles.item sit under this radio's own className / style
  const slot = slots('radio', {
    className: group?.itemClass ? tw(group.itemClass, className) : className,
    style: group?.itemStyle ? { ...group.itemStyle, ...style } : style,
    classNames,
    styles,
  });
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
        {...slot(
          'root',
          cx(
            'relative inline-flex items-center rounded-md px-3 transition-colors select-none',
            SEGMENT_H[group.size] ?? SEGMENT_H.middle,
            s.text,
            disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
            checked
              ? solid
                ? 'bg-primary font-medium text-white shadow-sm'
                : 'bg-surface font-medium text-ink shadow-sm ring-1 ring-black/5 dark:bg-surface-dark dark:text-ink-dark dark:ring-white/10'
              : 'text-ink/65 hover:text-ink dark:text-ink-dark/65 dark:hover:text-ink-dark',
            'has-focus-visible:ring-2 has-focus-visible:ring-primary/30'
          )
        )}
      >
        <input type="radio" name={group.name} value={value} checked={checked} disabled={disabled} onChange={select} {...slot('control', 'sr-only')} {...rest} />
        {children}
      </label>
    );
  }

  return (
    <label {...slot('root', cx('inline-flex items-center gap-2 select-none', disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'))}>
      <ChoiceBox type="radio" slot={slot} name={group?.name} value={value} checked={checked} disabled={disabled} onChange={select} {...rest} />
      {children !== undefined && <span {...slot('label', '')}>{children}</span>}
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
 * @param {object} classNames / styles        root (data-slot="radio-group") and item: every radio in the
 *                                            group (their root, data-slot="radio")
 * Other props (aria-*, data-*, ...) reach the root. Preset key: 'Radio.Group'.
 */
function Group(props) {
  const {
    options,
    value: valueProp,
    defaultValue,
    onChange,
    optionType = 'default',
    buttonStyle = 'outline',
    size: _size,
    disabled: _disabled,
    name,
    id: idProp,
    className,
    style,
    classNames,
    styles,
    children,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    ...rest
  } = useComponentProps('Radio.Group', props);
  const preset = useFieldPreset('Radio.Group');
  const { size, disabled, id, labelId } = useFieldProps({ size: props.size, disabled: props.disabled, id: idProp, preset });
  const [value, setValue] = useControlled(valueProp, defaultValue);
  const autoName = useId();
  const slot = slots('radio-group', { className, style, classNames, styles });

  const select = (v) => {
    setValue(v);
    onChange?.(fakeEvent(v, name));
  };

  return (
    <GroupContext.Provider value={{ value, select, disabled, optionType, buttonStyle, size, name: name ?? autoName, itemClass: classNames?.item, itemStyle: styles?.item }}>
      <div
        id={id}
        role="radiogroup"
        {...nameProps(ariaLabel, ariaLabelledby, labelId)}
        {...slot('root', cx('isolate', optionType === 'button' ? 'inline-flex gap-0.5 rounded-lg bg-page p-0.5 dark:bg-white/5' : 'flex flex-wrap gap-x-4 gap-y-2'))}
        {...rest}
      >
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

/** Radio.Button: a radio shown as a segmented button. Preset key: 'Radio.Button' (on top of 'Radio'). */
function RadioButton(props) {
  return <Radio {...useComponentProps('Radio.Button', props)} />;
}

Radio.Group = Group;
Radio.Button = RadioButton;
