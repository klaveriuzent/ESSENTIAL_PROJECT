import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CircleX, Eye, EyeOff, Loader2, Search as SearchIcon } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { HEIGHT, ROUNDED, cx, unless } from '../../lib/cx.js';
import { FIELD_SIZES, addonClass, fakeEvent, fieldBox, fullWidthUnless, innerInput, useControlled, useFieldProps } from '../Form/context.js';
import InputOTP from '../InputOTP/InputOTP.jsx';
import { useComponentLocale } from '../ConfigProvider/context.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleX, Eye, EyeOff, Loader2, Search: SearchIcon };

const iconSlot = 'flex shrink-0 items-center text-ink/65 dark:text-ink-dark/65 [&_svg]:size-4';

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

const DEFAULT_LOCALE = { clear: 'Clear', search: 'Search', showPassword: 'Show password', hidePassword: 'Hide password' };

/**
 * Text input.
 * onChange receives the native event: e.target.value.
 */
export default function Input({
  locale: localeProp,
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
  variant: variantProp,
  className,
  ...rest
}) {
  const { CircleX } = useIcons(ICONS);
  const locale = useComponentLocale('Input', DEFAULT_LOCALE, localeProp);
  const { size, disabled, status, id, variant } = useFieldProps({ size: sizeProp, disabled: disabledProp, status: statusProp, id: idProp, variant: variantProp });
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
        // className goes on this box only without addons; then it may replace height / corners
        addonBefore || addonAfter ? s.h : unless(className, s.h, HEIGHT),
        s.px,
        s.text,
        fieldBox({ status, disabled, variant, rounded: addonBefore || addonAfter ? radiusFor(addonBefore, addonAfter) : unless(className, 'rounded-md', ROUNDED) }),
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
        <button type="button" aria-label={locale.clear} onClick={clear} className={cx(iconSlot, 'cursor-pointer hover:text-ink/70 dark:hover:text-ink-dark/70')}>
          <CircleX />
        </button>
      )}
      {showCount && (
        <span className="shrink-0 text-xs text-ink/65 dark:text-ink-dark/65">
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
  const { Eye, EyeOff } = useIcons(ICONS);
  const [visible, setVisible] = useState(false);
  return (
    <Input
      {...props}
      type={visible ? 'text' : 'password'}
      suffix={
        visibilityToggle ? (
          // the toggle comes after the app's own suffix instead of replacing it
          <span className="flex items-center gap-1.5">
            {props.suffix}
            <button
              type="button"
              aria-label={visible ? 'Hide password' : 'Show password'}
              onClick={() => setVisible((v) => !v)}
              className="flex cursor-pointer hover:text-ink/70 dark:hover:text-ink-dark/70"
            >
              {visible ? <EyeOff /> : <Eye />}
            </button>
          </span>
        ) : (
          props.suffix
        )
      }
    />
  );
}

/** Multi-line input. autoSize grows with the content; { minRows, maxRows } limits it. */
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
  variant: variantProp,
  className,
  ...rest
}) {
  const { size, disabled, status, id, variant } = useFieldProps({ size: sizeProp, disabled: disabledProp, status: statusProp, id: idProp, variant: variantProp });
  const [value, setValue] = useControlled(valueProp, defaultValue);
  const ref = useRef(null);
  const text = value ?? '';
  const minRows = autoSize?.minRows;
  const maxRows = autoSize?.maxRows;

  // Height = content height, capped at maxRows (then it scrolls). minRows works through rows=.
  const resize = useCallback(() => {
    const el = ref.current;
    if (!autoSize || !el) return;
    const cs = getComputedStyle(el);
    const border = parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
    el.style.height = 'auto';
    const content = el.scrollHeight + border;
    let height = content;
    if (maxRows) {
      const line = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.5;
      height = Math.min(content, maxRows * line + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + border);
    }
    el.style.height = `${height}px`;
    el.style.overflowY = content > height ? 'auto' : 'hidden';
  }, [autoSize, maxRows]);

  useLayoutEffect(resize, [text, resize]);

  // Lines re-wrap when the width changes, and a textarea mounted while hidden (closed tab or panel)
  // measured 0: both show up as a width change.
  useEffect(() => {
    const el = ref.current;
    if (!autoSize || !el) return undefined;
    let width = el.offsetWidth;
    const ro = new ResizeObserver(() => {
      if (el.offsetWidth === width) return;
      width = el.offsetWidth;
      resize();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [autoSize, resize]);

  return (
    <div className={cx('relative', fullWidthUnless(className), className)}>
      <textarea
        ref={ref}
        id={id}
        rows={minRows ?? rows}
        value={text}
        disabled={disabled}
        maxLength={maxLength}
        aria-invalid={status === 'error' || undefined}
        onChange={(e) => {
          setValue(e.target.value);
          onChange?.(e);
        }}
        className={cx(
          'block w-full py-1.5 outline-none placeholder:text-ink/65 dark:placeholder:text-ink-dark/65',
          FIELD_SIZES[size].px,
          FIELD_SIZES[size].text,
          fieldBox({ status, disabled, variant }),
          autoSize ? 'resize-none' : 'resize-y',
          '[scrollbar-width:thin]' // its own border is the rounded box, so a thin bar keeps the corner neat
        )}
        {...rest}
      />
      {showCount && (
        <div className="mt-1 text-right text-xs text-ink/65 dark:text-ink-dark/65">
          {String(text).length}
          {maxLength ? ` / ${maxLength}` : ''}
        </div>
      )}
    </div>
  );
}

/** Input with a search button. enterButton = true or custom content shows a primary button. */
function Search({ locale: localeProp, onSearch, enterButton = false, loading = false, size: sizeProp, ...props }) {
  const { Loader2, Search: SearchIcon } = useIcons(ICONS);
  const locale = useComponentLocale('Input', DEFAULT_LOCALE, localeProp);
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
          <button type="button" aria-label={locale.search} disabled={disabled} onClick={search} className="flex cursor-pointer hover:text-primary dark:hover:text-primary-light">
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
              '-mx-3 flex items-center gap-1.5 rounded-r-md bg-primary px-4 text-white [&_svg]:size-4',
              disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:bg-primary/85',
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
Input.OTP = InputOTP;
