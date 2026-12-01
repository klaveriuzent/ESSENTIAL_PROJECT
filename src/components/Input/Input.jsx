import { useLayoutEffect, useRef, useState } from 'react';
import { CircleX, Eye, EyeOff, Loader2, Search as SearchIcon } from 'lucide-react';
import { cx } from '../../lib/cx.js';
import { FIELD_SIZES, addonClass, fakeEvent, fieldBox, fullWidthUnless, innerInput, useControlled, useFieldProps } from '../Form/context.js';

const iconSlot = 'flex shrink-0 items-center text-ink/45 dark:text-ink-dark/45 [&_svg]:size-4';

/** Wraps a field box with optional grey addons on the left/right. */
function withAddons(box, addonBefore, addonAfter, size) {
  if (!addonBefore && !addonAfter) return box;
  const h = FIELD_SIZES[size].h;
  return (
    <div className={cx('flex w-full', FIELD_SIZES[size].text)}>
      {addonBefore && <span className={cx(addonClass, h, 'rounded-l-md border-r-0')}>{addonBefore}</span>}
      {box}
      {addonAfter && <span className={cx(addonClass, h, 'rounded-r-md border-l-0')}>{addonAfter}</span>}
    </div>
  );
}

const radiusFor = (before, after) =>
  before && after ? 'rounded-none' : before ? 'rounded-r-md' : after ? 'rounded-l-md' : 'rounded-md';

/**
 * Text input.
 * onChange receives the native event: e.target.value.
 */
export default function Input({
  value: valueProp,
  defaultValue = '',
  onChange,
  onPressEnter,
  onKeyDown,
  size: sizeProp,
  status: statusProp,
  disabled: disabledProp,
  id: idProp,
  prefix,
  suffix,
  addonBefore,
  addonAfter,
  allowClear = false,
  maxLength,
  showCount = false,
  type = 'text',
  className,
  ...rest
}) {
  const { size, disabled, status, id } = useFieldProps({ size: sizeProp, disabled: disabledProp, status: statusProp, id: idProp });
  const [value, setValue] = useControlled(valueProp, defaultValue);
  const text = value ?? '';
  const s = FIELD_SIZES[size];

  const change = (e) => {
    setValue(e.target.value);
    onChange?.(e);
  };
  const clear = () => {
    setValue('');
    onChange?.(fakeEvent('', rest.name));
  };

  const box = (
    <span
      className={cx(
        'flex items-center gap-2',
        addonBefore || addonAfter ? 'w-full' : fullWidthUnless(className),
        s.h,
        s.px,
        s.text,
        fieldBox({ status, disabled, rounded: radiusFor(addonBefore, addonAfter) }),
        !addonBefore && !addonAfter && className
      )}
    >
      {prefix && <span className={iconSlot}>{prefix}</span>}
      <input
        id={id}
        type={type}
        value={text}
        disabled={disabled}
        maxLength={maxLength}
        aria-invalid={status === 'error' || undefined}
        onChange={change}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onPressEnter?.(e);
          onKeyDown?.(e);
        }}
        className={innerInput}
        {...rest}
      />
      {allowClear && text !== '' && !disabled && (
        <button type="button" aria-label="Clear" onClick={clear} className={cx(iconSlot, 'cursor-pointer hover:text-ink/70 dark:hover:text-ink-dark/70')}>
          <CircleX />
        </button>
      )}
      {showCount && (
        <span className="shrink-0 text-xs text-ink/45 dark:text-ink-dark/45">
          {String(text).length}
          {maxLength ? ` / ${maxLength}` : ''}
        </span>
      )}
      {suffix && <span className={iconSlot}>{suffix}</span>}
    </span>
  );

  return addonBefore || addonAfter ? (
    <div className={cx(fullWidthUnless(className), className)}>{withAddons(box, addonBefore, addonAfter, size)}</div>
  ) : (
    box
  );
}

/** Password input with a show/hide toggle. */
function Password({ visibilityToggle = true, ...props }) {
  const [visible, setVisible] = useState(false);
  return (
    <Input
      {...props}
      type={visible ? 'text' : 'password'}
      suffix={
        visibilityToggle ? (
          <button
            type="button"
            aria-label={visible ? 'Hide password' : 'Show password'}
            onClick={() => setVisible((v) => !v)}
            className="flex cursor-pointer hover:text-ink/70 dark:hover:text-ink-dark/70"
          >
            {visible ? <EyeOff /> : <Eye />}
          </button>
        ) : (
          props.suffix
        )
      }
    />
  );
}

/** Multi-line input. autoSize grows with the content. */
function TextArea({
  value: valueProp,
  defaultValue = '',
  onChange,
  rows = 4,
  autoSize = false,
  showCount = false,
  maxLength,
  size: sizeProp,
  status: statusProp,
  disabled: disabledProp,
  id: idProp,
  className,
  ...rest
}) {
  const { size, disabled, status, id } = useFieldProps({ size: sizeProp, disabled: disabledProp, status: statusProp, id: idProp });
  const [value, setValue] = useControlled(valueProp, defaultValue);
  const ref = useRef(null);
  const text = value ?? '';

  useLayoutEffect(() => {
    if (!autoSize || !ref.current) return;
    ref.current.style.height = 'auto';
    ref.current.style.height = `${ref.current.scrollHeight + 2}px`;
  }, [text, autoSize]);

  return (
    <div className={cx('relative', fullWidthUnless(className), className)}>
      <textarea
        ref={ref}
        id={id}
        rows={rows}
        value={text}
        disabled={disabled}
        maxLength={maxLength}
        aria-invalid={status === 'error' || undefined}
        onChange={(e) => {
          setValue(e.target.value);
          onChange?.(e);
        }}
        className={cx(
          'block w-full py-1.5 outline-none placeholder:text-ink/40 dark:placeholder:text-ink-dark/40',
          FIELD_SIZES[size].px,
          FIELD_SIZES[size].text,
          fieldBox({ status, disabled }),
          autoSize ? 'resize-none overflow-hidden' : 'resize-y'
        )}
        {...rest}
      />
      {showCount && (
        <div className="mt-1 text-right text-xs text-ink/45 dark:text-ink-dark/45">
          {String(text).length}
          {maxLength ? ` / ${maxLength}` : ''}
        </div>
      )}
    </div>
  );
}

/** Input with a search button. enterButton = true or custom content shows a primary button. */
function Search({ onSearch, enterButton = false, loading = false, size: sizeProp, ...props }) {
  const { size, disabled } = useFieldProps({ size: sizeProp, disabled: props.disabled });
  const [value, setValue] = useControlled(props.value, props.defaultValue ?? '');
  const search = (e) => onSearch?.(value ?? '', e);
  const icon = loading ? <Loader2 className="animate-spin" /> : <SearchIcon />;
  const h = FIELD_SIZES[size].h;

  return (
    <Input
      {...props}
      size={size}
      value={value ?? ''}
      onChange={(e) => {
        setValue(e.target.value);
        props.onChange?.(e);
      }}
      onPressEnter={search}
      suffix={
        !enterButton && (
          <button type="button" aria-label="Search" disabled={disabled} onClick={search} className="flex cursor-pointer hover:text-primary">
            {icon}
          </button>
        )
      }
      addonAfter={
        enterButton && (
          <button
            type="button"
            disabled={disabled}
            onClick={search}
            className={cx(
              '-mx-3 flex cursor-pointer items-center gap-1.5 rounded-r-md bg-primary px-4 text-white hover:bg-primary/85 [&_svg]:size-4',
              h
            )}
          >
            {enterButton === true ? icon : <>{loading && icon}{enterButton}</>}
          </button>
        )
      }
    />
  );
}

Input.Password = Password;
Input.TextArea = TextArea;
Input.Search = Search;
