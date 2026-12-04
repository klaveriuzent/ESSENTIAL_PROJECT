import { Children, cloneElement, createContext, isValidElement, useContext, useEffect, useId, useReducer, useRef } from 'react';
import { MARGIN_BOTTOM, cx, unless } from '../../lib/cx.js';
import { FormConfigContext, FormItemContext } from './context.js';
import { RULE_MESSAGES, runRules } from './rules.js';
import { useComponentLocale } from '../ConfigProvider/context.js';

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

/** The form "instance" returned by Form.useForm(). */
function createFormStore() {
  const listeners = new Set();
  const store = {
    values: {},
    errors: {},
    fields: new Map(), // name -> { rules, label }
    runs: {}, // name -> number of the latest validation, so an older async result cannot overwrite it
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
        store.runs[n] = (store.runs[n] ?? 0) + 1; // a validation still running must not bring errors back
      }
      store.values = values;
      store.errors = errors;
      store.notify();
    },
    validateField: async (name) => {
      const run = (store.runs[name] = (store.runs[name] ?? 0) + 1);
      const field = store.fields.get(name);
      const errors = await runRules(field?.rules, store.values[name], field?.label, store.values, store.messages);
      // a newer validation (the user kept typing) or a reset happened meanwhile: its result counts
      if (store.runs[name] === run) {
        store.errors = { ...store.errors, [name]: errors };
        store.notify();
      }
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
 * @param name            form name; field ids become "<name>_<field>"
 * @param initialValues
 * @param onFinish        (values) => void, after validation passes
 * @param onFinishFailed  ({ values, errorFields }) => void
 * @param onValuesChange  (changedValues, allValues) => void
 * @param layout          'horizontal' | 'vertical' | 'inline'
 * @param labelCol        { span } out of 24, horizontal layout
 * @param wrapperCol      { span } out of 24, horizontal layout
 * @param size            default size for every field
 * @param disabled        disables every field
 * @param variant         field look for every field: 'outlined' | 'filled' | 'borderless' | 'underlined'
 * @param labelAlign      'left' (default) | 'right', horizontal layout
 * @param requiredMark    show a red * after the label of required fields
 * @param colon           show ":" after labels (horizontal); off by default
 */
function Form({
  form: formProp,
  name: formName,
  initialValues,
  onFinish,
  onFinishFailed,
  onValuesChange,
  layout = 'horizontal',
  labelCol,
  wrapperCol,
  labelAlign = 'left',
  size,
  disabled,
  variant,
  requiredMark = true,
  colon = false,
  locale: localeProp,
  className,
  children,
}) {
  const [store] = useForm(formProp);
  // validation messages; the store reads them whenever it validates
  store.messages = useComponentLocale('Form', RULE_MESSAGES, localeProp);
  const [, rerender] = useReducer((x) => x + 1, 0);
  // field ids are "<form name>_<field>"; unnamed forms get a unique prefix, so two forms with
  // an "email" field on one page do not share an id
  const autoPrefix = useId();
  const idPrefix = formName ?? `form${autoPrefix.replace(/[^\w-]/g, '')}`;

  if (!store.initialized) {
    store.initialValues = { ...initialValues };
    store.values = { ...initialValues };
    store.initialized = true;
  }
  store.callbacks = { onFinish, onFinishFailed, onValuesChange };

  useEffect(() => store.subscribe(rerender), [store]);

  return (
    <FormConfigContext.Provider value={{ size, disabled, variant }}>
      <FormContext.Provider value={{ store, idPrefix, layout, labelCol, wrapperCol, labelAlign, requiredMark, colon }}>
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
  style,
  children,
}) {
  const ctx = useContext(FormContext);
  const autoId = useId();
  const store = ctx?.store;
  const id = name !== undefined && ctx ? `${ctx.idPrefix}_${name}` : autoId;

  // Register the field so validateFields() knows its rules. Render keeps the rules current; the
  // effect registers again after a cleanup (StrictMode remount, or another Item with the same name
  // unmounting while this one mounts), which would otherwise leave the field unvalidated.
  const field = { rules, label };
  const fieldRef = useRef(field);
  fieldRef.current = field;
  if (store && name !== undefined) store.fields.set(name, field);
  useEffect(() => {
    if (!store || name === undefined) return;
    store.fields.set(name, fieldRef.current);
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

  const labelId = label !== undefined && !noStyle ? `${id}-label` : undefined;
  const content = <FormItemContext.Provider value={{ status, id, labelId }}>{control}</FormItemContext.Provider>;
  if (noStyle) return content;

  const layout = ctx?.layout ?? 'vertical';
  const horizontal = layout === 'horizontal';
  const labelCol = itemLabelCol ?? ctx?.labelCol;
  const wrapperCol = itemWrapperCol ?? ctx?.wrapperCol;
  const messages = help !== undefined ? [help] : errors;

  return (
    <div
      className={cx(unless(className, layout === 'inline' ? 'mb-4' : 'mb-5', MARGIN_BOTTOM), layout === 'inline' && 'flex items-start', horizontal && 'flex flex-wrap items-start', className)}
      style={style}
    >
      {label !== undefined ? (
        <div
          style={horizontal ? spanStyle(labelCol) : undefined}
          className={cx(
            horizontal ? cx('w-full min-h-8 py-1.5 sm:w-auto sm:pr-3', spanClass(labelCol)) : layout === 'inline' ? 'min-h-8 py-1.5' : 'pb-1.5',
            horizontal && ctx?.labelAlign === 'right' && 'sm:text-right',
            layout === 'inline' && 'pr-2'
          )}
        >
          <label id={labelId} htmlFor={id} className="text-sm font-medium text-ink/85 dark:text-ink-dark/85">
            {label}
            {horizontal && ctx?.colon === true && typeof label === 'string' && ':'}
            {isRequired && ctx?.requiredMark !== false && (
              <span aria-hidden="true" className="ml-0.5 text-danger dark:text-danger-light">
                *
              </span>
            )}
          </label>
        </div>
      ) : (
        horizontal && labelCol?.span && <div className={cx('hidden sm:block', spanClass(labelCol))} style={spanStyle(labelCol)} />
      )}
      <div style={horizontal ? spanStyle(wrapperCol) : undefined} className={cx(horizontal && cx('w-full min-w-0 basis-full sm:w-auto', wrapperCol?.span ? spanClass(wrapperCol) : 'sm:flex-1 sm:basis-0'))}>
        <div className="flex min-h-8 items-center">{content}</div>
        {messages.length > 0 && (
          <div role="alert" className={cx('mt-1 text-sm', status === 'error' ? 'text-danger dark:text-danger-light' : status === 'warning' ? 'text-amber-600' : 'text-ink/65 dark:text-ink-dark/65')}>
            {messages.map((m, i) => (
              <div key={i}>{m}</div>
            ))}
          </div>
        )}
        {extra && <div className="mt-1 text-sm text-ink/65 dark:text-ink-dark/65">{extra}</div>}
      </div>
    </div>
  );
}

Form.Item = Item;
Form.useForm = useForm;

export default Form;
