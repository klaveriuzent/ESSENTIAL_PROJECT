import { Children, cloneElement, createContext, isValidElement, useContext, useEffect, useId, useReducer, useRef } from 'react';
import { cx } from '../../lib/cx.js';
import { FormConfigContext, FormItemContext } from './context.js';

/*
 * Form:
 *   const [form] = Form.useForm();
 *   <Form form={form} initialValues={...} onFinish={(values) => ...}>
 *     <Form.Item name="email" label="Email" rules={[{ required: true }, { type: 'email' }]}>
 *       <Input />
 *     </Form.Item>
 *   </Form>
 * Form.Item injects `value` + `onChange` into its child (valuePropName / trigger change that).
 */

const isEmpty = (v) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_RE = /^https?:\/\/\S+$/i;

/** Runs the rules of one field; resolves to a list of error messages. */
async function runRules(rules = [], value, label, allValues) {
  const name = typeof label === 'string' ? label : 'This field';
  const errors = [];
  for (const rule of rules) {
    const r = typeof rule === 'function' ? rule({ getFieldValue: (n) => allValues[n] }) : rule;
    const msg = (fallback) => r.message ?? fallback;
    if (r.required && (isEmpty(value) || (r.whitespace && typeof value === 'string' && !value.trim()))) {
      errors.push(msg(`${name} is required`));
      continue;
    }
    // Type / length / pattern checks only apply to filled values; a validator always runs 
    if (!isEmpty(value)) {
      const len = typeof value === 'number' ? value : value.length;
      const unit = typeof value === 'number' ? '' : ' characters';
      if (r.type === 'email' && !EMAIL.test(value)) errors.push(msg(`${name} is not a valid email`));
      else if (r.type === 'url' && !URL_RE.test(value)) errors.push(msg(`${name} is not a valid URL`));
      else if (r.type === 'number' && typeof value !== 'number') errors.push(msg(`${name} must be a number`));
      else if (r.len !== undefined && len !== r.len) errors.push(msg(`${name} must be exactly ${r.len}${unit}`));
      else if (r.min !== undefined && len < r.min) errors.push(msg(`${name} must be at least ${r.min}${unit}`));
      else if (r.max !== undefined && len > r.max) errors.push(msg(`${name} cannot be longer than ${r.max}${unit}`));
      else if (r.pattern && !r.pattern.test(value)) errors.push(msg(`${name} does not match the pattern`));
    }
    if (r.validator) {
      try {
        await r.validator(r, value);
      } catch (e) {
        errors.push(r.message ?? (e instanceof Error ? e.message : String(e)));
      }
    }
  }
  return errors;
}

/** The form "instance" returned by Form.useForm(). */
function createFormStore() {
  const listeners = new Set();
  const store = {
    values: {},
    errors: {},
    fields: new Map(), // name -> { rules, label }
    initialValues: {},
    initialized: false,
    callbacks: {},
    notify: () => listeners.forEach((l) => l()),
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },

    getFieldValue: (name) => store.values[name],
    getFieldsValue: () => ({ ...store.values }),
    getFieldError: (name) => store.errors[name] ?? [],
    setFieldValue: (name, value) => {
      store.values = { ...store.values, [name]: value };
      store.notify();
    },
    setFieldsValue: (values) => {
      store.values = { ...store.values, ...values };
      store.notify();
    },
    resetFields: (names) => {
      const list = names ?? Object.keys({ ...store.values, ...store.initialValues });
      const values = { ...store.values };
      const errors = { ...store.errors };
      for (const n of list) {
        values[n] = store.initialValues[n];
        delete errors[n];
      }
      store.values = values;
      store.errors = errors;
      store.notify();
    },
    validateField: async (name) => {
      const field = store.fields.get(name);
      const errors = await runRules(field?.rules, store.values[name], field?.label, store.values);
      store.errors = { ...store.errors, [name]: errors };
      store.notify();
      return errors;
    },
    /** Resolves with the values, or rejects with { values, errorFields: [{ name, errors }] }. */
    validateFields: async (names) => {
      const list = names ?? [...store.fields.keys()];
      const results = await Promise.all(list.map(async (n) => ({ name: n, errors: await store.validateField(n) })));
      const errorFields = results.filter((r) => r.errors.length);
      if (errorFields.length) throw { values: store.getFieldsValue(), errorFields };
      return store.getFieldsValue();
    },
    submit: async () => {
      try {
        const values = await store.validateFields();
        store.callbacks.onFinish?.(values);
      } catch (err) {
        if (err?.errorFields) store.callbacks.onFinishFailed?.(err);
        else throw err;
      }
    },
  };
  return store;
}

/** const [form] = Form.useForm(); */
function useForm(form) {
  const ref = useRef(form);
  if (!ref.current) ref.current = createFormStore();
  return [ref.current];
}

const FormContext = createContext(null);

/** "span" of a 24-column grid's labelCol={{ span: 6 }}. Applied from the sm breakpoint; on phones labels sit above fields. */
const spanStyle = (col) => (col?.span ? { '--col': `${(col.span / 24) * 100}%` } : undefined);
const spanClass = (col) => col?.span && 'sm:flex-none sm:basis-(--col) sm:max-w-(--col)';

/**
 * @param form            instance from Form.useForm() (optional)
 * @param initialValues
 * @param onFinish        (values) => void, after validation passes
 * @param onFinishFailed  ({ values, errorFields }) => void
 * @param onValuesChange  (changedValues, allValues) => void
 * @param layout          'horizontal' | 'vertical' | 'inline'
 * @param labelCol        { span } out of 24, horizontal layout
 * @param wrapperCol      { span } out of 24, horizontal layout
 * @param size            default size for every field
 * @param disabled        disables every field
 * @param requiredMark    show * on required fields
 * @param colon           show ":" after labels (horizontal)
 */
function Form({
  form: formProp,
  initialValues,
  onFinish,
  onFinishFailed,
  onValuesChange,
  layout = 'horizontal',
  labelCol,
  wrapperCol,
  labelAlign = 'right',
  size,
  disabled,
  requiredMark = true,
  colon = true,
  className,
  children,
}) {
  const [store] = useForm(formProp);
  const [, rerender] = useReducer((x) => x + 1, 0);

  if (!store.initialized) {
    store.initialValues = { ...initialValues };
    store.values = { ...initialValues };
    store.initialized = true;
  }
  store.callbacks = { onFinish, onFinishFailed, onValuesChange };

  useEffect(() => store.subscribe(rerender), [store]);

  return (
    <FormConfigContext.Provider value={{ size, disabled }}>
      <FormContext.Provider value={{ store, layout, labelCol, wrapperCol, labelAlign, requiredMark, colon }}>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            store.submit();
          }}
          onReset={(e) => {
            e.preventDefault();
            store.resetFields();
          }}
          className={cx(layout === 'inline' && 'flex flex-wrap items-start gap-x-4', className)}
        >
          {children}
        </form>
      </FormContext.Provider>
    </FormConfigContext.Provider>
  );
}

/** Reads the value out of whatever the control's onChange gives us. */
function valueFromEvent(e, valuePropName) {
  // Upload reports { file, fileList }; with valuePropName="fileList" the list is the value
  if (valuePropName === 'fileList' && e && Array.isArray(e.fileList)) return e.fileList;
  if (e && typeof e === 'object' && 'target' in e && e.target) {
    return valuePropName === 'checked' || e.target.type === 'checkbox' ? e.target.checked : e.target.value;
  }
  return e;
}

/**
 * @param name           field name in the form values
 * @param label
 * @param rules          [{ required, message, type, min, max, len, pattern, whitespace, validator }]
 * @param required       show the * without a required rule
 * @param valuePropName  'checked' for Checkbox / Switch, 'fileList' for Upload
 * @param getValueFromEvent  (...args) => value, custom way to read the value from the change event
 * @param trigger        event prop that reports changes (default 'onChange')
 * @param help           text below the field (replaces error messages)
 * @param extra          extra hint below the field
 * @param validateStatus force a status: 'error' | 'warning'
 * @param noStyle        only connect the field, no label / spacing
 */
function Item({
  name,
  label,
  rules,
  required,
  valuePropName = 'value',
  trigger = 'onChange',
  getValueFromEvent,
  help,
  extra,
  validateStatus,
  noStyle = false,
  labelCol: itemLabelCol,
  wrapperCol: itemWrapperCol,
  className,
  children,
}) {
  const ctx = useContext(FormContext);
  const autoId = useId();
  const store = ctx?.store;
  const id = name ? `form-item-${name}` : autoId;

  // Register the field so validateFields() knows its rules.
  if (store && name !== undefined) store.fields.set(name, { rules, label });
  useEffect(() => {
    if (!store || name === undefined) return;
    return () => store.fields.delete(name);
  }, [store, name]);

  const errors = store && name !== undefined ? store.getFieldError(name) : [];
  const status = validateStatus ?? (errors.length ? 'error' : undefined);
  const isRequired = required ?? rules?.some((r) => typeof r === 'object' && r.required);

  let control = children;
  if (store && name !== undefined && isValidElement(children)) {
    const value = store.getFieldValue(name);
    control = cloneElement(Children.only(children), {
      [valuePropName]: valuePropName === 'checked' ? !!value : valuePropName === 'fileList' ? (value ?? []) : (value ?? null),
      [trigger]: (...args) => {
        children.props[trigger]?.(...args);
        const next = getValueFromEvent ? getValueFromEvent(...args) : valueFromEvent(args[0], valuePropName);
        store.setFieldValue(name, next);
        store.callbacks.onValuesChange?.({ [name]: next }, store.getFieldsValue());
        if (rules?.length) store.validateField(name);
      },
    });
  }

  const content = <FormItemContext.Provider value={{ status, id }}>{control}</FormItemContext.Provider>;
  if (noStyle) return content;

  const layout = ctx?.layout ?? 'vertical';
  const horizontal = layout === 'horizontal';
  const labelCol = itemLabelCol ?? ctx?.labelCol;
  const wrapperCol = itemWrapperCol ?? ctx?.wrapperCol;
  const messages = help !== undefined ? [help] : errors;

  return (
    <div className={cx(layout === 'inline' ? 'mb-4 flex items-start' : 'mb-5', horizontal && 'flex flex-wrap items-start', className)}>
      {label !== undefined ? (
        <div
          style={horizontal ? spanStyle(labelCol) : undefined}
          className={cx(
            horizontal ? cx('w-full min-h-8 py-1.5 sm:w-auto sm:pr-3', spanClass(labelCol)) : layout === 'inline' ? 'min-h-8 py-1.5' : 'pb-1.5',
            horizontal && ctx?.labelAlign !== 'left' && 'sm:text-right',
            layout === 'inline' && 'pr-2'
          )}
        >
          <label htmlFor={id} className="text-sm text-ink/90 dark:text-ink-dark/90">
            {isRequired && ctx?.requiredMark !== false && <span className="mr-1 text-danger">*</span>}
            {label}
            {horizontal && ctx?.colon !== false && typeof label === 'string' && ':'}
          </label>
        </div>
      ) : (
        horizontal && labelCol?.span && <div className={cx('hidden sm:block', spanClass(labelCol))} style={spanStyle(labelCol)} />
      )}
      <div style={horizontal ? spanStyle(wrapperCol) : undefined} className={cx(horizontal && cx('w-full min-w-0 flex-1 sm:w-auto', spanClass(wrapperCol)))}>
        <div className="flex min-h-8 items-center">{content}</div>
        {messages.length > 0 && (
          <div role="alert" className={cx('mt-1 text-sm', status === 'error' ? 'text-danger' : status === 'warning' ? 'text-amber-600' : 'text-ink/60')}>
            {messages.map((m, i) => (
              <div key={i}>{m}</div>
            ))}
          </div>
        )}
        {extra && <div className="mt-1 text-sm text-ink/55 dark:text-ink-dark/55">{extra}</div>}
      </div>
    </div>
  );
}

Form.Item = Item;
Form.useForm = useForm;

export default Form;
