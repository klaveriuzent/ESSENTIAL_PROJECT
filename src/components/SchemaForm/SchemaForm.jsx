import { useEffect, useMemo, useReducer } from 'react';
import { cx } from '../../lib/cx.js';
import { Paperclip } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import Form from '../Form/Form.jsx';
import { useFieldProps } from '../Form/context.js';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.js';
import AutoComplete from '../AutoComplete/AutoComplete.jsx';
import Button from '../Button/Button.jsx';
import Cascader from '../Cascader/Cascader.jsx';
import Checkbox from '../Checkbox/Checkbox.jsx';
import CurrencyInput from '../CurrencyInput/CurrencyInput.jsx';
import DatePicker from '../DatePicker/DatePicker.jsx';
import Input from '../Input/Input.jsx';
import InputNumber from '../InputNumber/InputNumber.jsx';
import LineItems from '../LineItems/LineItems.jsx';
import Radio from '../Radio/Radio.jsx';
import Rate from '../Rate/Rate.jsx';
import Select from '../Select/Select.jsx';
import Signature from '../Signature/Signature.jsx';
import Slider from '../Slider/Slider.jsx';
import Switch from '../Switch/Switch.jsx';
import TagInput from '../TagInput/TagInput.jsx';
import TreeSelect from '../TreeSelect/TreeSelect.jsx';
import Upload from '../Upload/Upload.jsx';
import {
  GRID_CLASS,
  displayText,
  evalCondition,
  fieldRules,
  isDisabled,
  isVisible,
  normalizeSchema,
  optionsOf,
  schemaDefaults,
  spanClass,
  validateSchema,
  visibleValues,
} from './schemaForm.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Paperclip };

const DEFAULT_LOCALE = {
  submit: 'Submit',
  reset: 'Reset',
  yes: 'Yes',
  no: 'No',
  empty: '-',
  upload: 'Attach file',
  signature: 'Signature',
  mustCheck: (label) => `${label} must be checked`,
  unknownType: (type) => `Unknown field type "${type}"`,
};

/*
 * Built-in field types. options: true passes the option list as `options`, a string as that prop.
 * valuePropName / trigger work as on Form.Item.
 */
const BUILTIN = {
  text: { component: Input },
  email: { component: Input, props: { type: 'email' } },
  password: { component: Input.Password },
  textarea: { component: Input.TextArea, props: { rows: 3 } },
  number: { component: InputNumber },
  currency: { component: CurrencyInput },
  select: { component: Select, options: true },
  multiselect: { component: Select, options: true, props: { mode: 'multiple' } },
  treeselect: { component: TreeSelect, options: 'treeData' },
  cascader: { component: Cascader, options: true },
  autocomplete: { component: AutoComplete, options: true },
  date: { component: DatePicker },
  daterange: { component: DatePicker.RangePicker },
  checkbox: { component: Checkbox, valuePropName: 'checked' },
  checkboxgroup: { component: Checkbox.Group, options: true },
  radio: { component: Radio.Group, options: true },
  switch: { component: Switch, valuePropName: 'checked' },
  tags: { component: TagInput },
  upload: { component: Upload, valuePropName: 'fileList' },
  lineitems: { component: LineItems },
  rate: { component: Rate },
  slider: { component: Slider },
  signature: { component: Signature },
};

/** Field types SchemaForm knows without `widgets`. */
export const FIELD_TYPES = Object.keys(BUILTIN);

/** A custom widget as a plain component, or { component, valuePropName?, trigger?, options?, props?, renderReadOnly? }. */
const asWidget = (w) => (typeof w === 'function' || (w && w.$$typeof) ? { component: w, custom: true } : w ? { custom: true, ...w } : null);

/** Passes the Form.Item's id / label id and status to a custom widget, so it can name itself. */
function WidgetHost({ component: Component, ...props }) {
  const field = useFieldProps({ disabled: props.disabled });
  return <Component id={field.id} aria-labelledby={field.labelId} status={field.status} {...props} disabled={field.disabled} />;
}

/**
 * A form built from a schema written as plain JSON, so a new approval form (PR, PO, reimbursement, vendor
 * registration) is configured instead of coded. Runs on Form: same form instance, rules and callbacks.
 *
 * @param {object} schema        { layout?, columns?, fields?, sections?: [{ title, description, columns?, visibleWhen?, fields }] }
 *        field: { name, label, type, required, requiredWhen, rules, placeholder, options | optionsKey,
 *        props, help, span, visibleWhen, hiddenWhen, disabledWhen, defaultValue, text }
 *        conditions are JSON: { field, eq | ne | in | notIn | includes | gt | gte | lt | lte | empty | filled | truthy },
 *        { all: [...] }, { any: [...] }, { not: cond }
 * @param form            instance from Form.useForm() (optional)
 * @param initialValues   win over the schema's defaultValue
 * @param onFinish        (values) => void after validation; hidden fields are left out unless preserveHidden
 * @param onFinishFailed / onValuesChange   as on Form
 * @param {boolean} readOnly   show the values as text (approval detail pages); no inputs, no buttons
 * @param {object} widgets     custom field types: { type: Component | { component, valuePropName?, trigger?, options?, props?, renderReadOnly?(value, field) } }
 * @param {object} options     option lists by key, for fields with optionsKey (master data from a server)
 * @param {boolean} preserveHidden   keep the values of hidden fields in onFinish
 * @param {boolean|ReactNode} actions   submit + reset buttons (true), none (false), or your own content
 * @param layout / columns     override the schema's
 * @param labelCol / wrapperCol / size / disabled / variant / requiredMark / colon / name   passed to Form
 * @param {object} locale      { submit, reset, yes, no, empty, upload, signature, mustCheck(label), unknownType(type) }
 */
function SchemaForm({
  schema,
  form: formProp,
  initialValues,
  onFinish,
  onFinishFailed,
  onValuesChange,
  readOnly = false,
  widgets,
  options: optionsMap,
  preserveHidden = false,
  actions = true,
  layout: layoutProp,
  columns: columnsProp,
  labelCol,
  wrapperCol,
  size,
  disabled,
  variant,
  requiredMark,
  colon,
  name,
  locale: localeProp,
  className,
}) {
  const { Paperclip } = useIcons(ICONS);
  const locale = useComponentLocale('SchemaForm', DEFAULT_LOCALE, localeProp);
  const fmt = useFormatLocale();
  const [store] = Form.useForm(formProp);
  const [, rerender] = useReducer((x) => x + 1, 0);
  useEffect(() => store.subscribe(rerender), [store]);

  const norm = useMemo(() => {
    const n = normalizeSchema(schema);
    if (columnsProp) n.sections = n.sections.map((s) => ({ ...s, columns: Math.min(columnsProp, 4), fields: s.fields.map((f) => ({ ...f, span: Math.min(f.span, columnsProp) })) }));
    return n;
  }, [schema, columnsProp]);
  const defaults = useMemo(() => schemaDefaults(schema), [schema]);
  const startValues = useMemo(() => ({ ...defaults, ...initialValues }), [defaults, initialValues]);

  // the Form fills the store on its first render; read-only mode has no Form, so fill it here
  if (!store.initialized && readOnly) {
    store.initialValues = { ...startValues };
    store.values = { ...startValues };
    store.initialized = true;
  }
  const values = store.initialized ? store.values : startValues;

  // a schema that changes later (an editor) brings new defaults: apply them to fields still empty
  useEffect(() => {
    if (!store.initialized) return;
    const add = {};
    for (const [k, v] of Object.entries(defaults)) if (store.values[k] === undefined && !(k in store.initialValues)) add[k] = v;
    if (Object.keys(add).length) {
      store.initialValues = { ...store.initialValues, ...add };
      store.setFieldsValue(add);
    }
  }, [defaults, store]);

  const widgetOf = (type) => asWidget(widgets?.[type]) ?? BUILTIN[type];
  const layout = layoutProp ?? norm.layout;

  const renderControl = (field, widget, fieldDisabled) => {
    const opts = widget.options ? (field.type === 'treeselect' || field.type === 'cascader' ? (field.options ?? optionsMap?.[field.optionsKey]) : optionsOf(field, optionsMap)) : undefined;
    const props = { ...widget.props, ...field.props };
    if (field.placeholder !== undefined) props.placeholder = field.placeholder;
    if (widget.options) props[widget.options === true ? 'options' : widget.options] = opts ?? [];
    if (fieldDisabled) props.disabled = true;
    if (widget.custom) return <WidgetHost component={widget.component} field={field} options={optionsOf(field, optionsMap)} {...props} />;
    const Component = widget.component;
    if (field.type === 'checkbox') return <Checkbox {...props}>{field.text}</Checkbox>;
    if (field.type === 'upload') {
      return (
        <Upload beforeUpload={props.action || props.customRequest ? undefined : () => false} {...props}>
          <Button icon={<Paperclip />} disabled={fieldDisabled || disabled}>
            {field.text ?? locale.upload}
          </Button>
        </Upload>
      );
    }
    return <Component {...props} />;
  };

  const renderReadOnlyValue = (field, widget, value) => {
    if (widget?.renderReadOnly) return widget.renderReadOnly(value, field);
    if (field.type === 'lineitems') return <LineItems {...field.props} value={value ?? []} readOnly />;
    if (field.type === 'rate' && typeof value === 'number') return <Rate {...field.props} value={value} readOnly aria-label={`${field.label}: ${value}`} />;
    if (field.type === 'signature' && value) return <img src={value} alt={`${locale.signature}: ${field.label}`} className="h-20 max-w-full rounded border border-line bg-white object-contain dark:border-line-dark" />;
    const opts = field.type === 'treeselect' || field.type === 'cascader' ? (field.options ?? optionsMap?.[field.optionsKey]) : optionsOf(field, optionsMap);
    const text = displayText(field, value, { options: opts, numberLocale: fmt.numberLocale, lang: fmt.lang === 'en' ? 'en-US' : fmt.numberLocale, yes: locale.yes, no: locale.no });
    return text === '' ? <span className="text-ink/65 dark:text-ink-dark/65">{locale.empty}</span> : <span className="whitespace-pre-line">{text}</span>;
  };

  const renderSection = (section, body, Grid = 'div') => (
    <fieldset key={section.key} className="m-0 min-w-0 border-0 p-0 [&+fieldset]:mt-2 [&+fieldset]:border-t [&+fieldset]:border-line [&+fieldset]:pt-5 dark:[&+fieldset]:border-line-dark">
      {section.title && <legend className="float-left mb-1 w-full p-0 text-base font-semibold text-ink dark:text-ink-dark">{section.title}</legend>}
      {section.description && <p className="clear-both mb-4 text-sm text-ink/65 dark:text-ink-dark/65">{section.description}</p>}
      <Grid className={cx('clear-both grid gap-x-4', GRID_CLASS[section.columns], section.title && !section.description && 'pt-3')}>{body}</Grid>
    </fieldset>
  );

  const sections = norm.sections.filter((s) => isVisible(s, values));

  if (readOnly) {
    return (
      <div className={cx('text-ink dark:text-ink-dark', className)}>
        {sections.map((section) =>
          renderSection(
            section,
            section.fields
              .filter((f) => isVisible(f, values))
              .map((f) => {
                const widget = widgetOf(f.type);
                return (
                  <div key={f.key} className={cx('mb-4 min-w-0', spanClass(f.span, section.columns), f.type === 'lineitems' && 'col-span-full')}>
                    <dt className="text-sm text-ink/65 dark:text-ink-dark/65">{f.label}</dt>
                    <dd className="mt-0.5 break-words text-sm">{renderReadOnlyValue(f, widget, values[f.name])}</dd>
                  </div>
                );
              }),
            'dl'
          )
        )}
      </div>
    );
  }

  return (
    <Form
      form={store}
      name={name}
      initialValues={startValues}
      onFinish={(v) => onFinish?.(preserveHidden ? v : visibleValues(schema, v))}
      onFinishFailed={onFinishFailed}
      onValuesChange={onValuesChange}
      layout={layout}
      labelCol={labelCol}
      wrapperCol={wrapperCol}
      size={size}
      disabled={disabled}
      variant={variant}
      requiredMark={requiredMark}
      colon={colon}
      className={className}
    >
      {sections.map((section) =>
        renderSection(
          section,
          section.fields
            .filter((f) => isVisible(f, values))
            .map((f) => {
              const widget = widgetOf(f.type);
              const span = cx(spanClass(f.span, section.columns), f.type === 'lineitems' && 'col-span-full');
              if (!widget) {
                return (
                  <div key={f.key} role="alert" className={cx('mb-5 rounded-md border border-dashed border-warning bg-warning/10 px-3 py-2 text-sm text-ink dark:text-ink-dark', span)}>
                    {locale.unknownType(f.type)}
                  </div>
                );
              }
              return (
                <Form.Item
                  key={f.key}
                  name={f.name}
                  label={f.label}
                  rules={fieldRules(f, values, locale.mustCheck)}
                  extra={f.help}
                  valuePropName={widget.valuePropName ?? 'value'}
                  trigger={widget.trigger ?? 'onChange'}
                  className={span || undefined}
                >
                  {renderControl(f, widget, isDisabled(f, values))}
                </Form.Item>
              );
            })
        )
      )}
      {actions === true ? (
        <div className="flex flex-wrap gap-2 pt-1">
          <Button type="primary" htmlType="submit" disabled={disabled}>
            {locale.submit}
          </Button>
          <Button htmlType="reset" disabled={disabled}>
            {locale.reset}
          </Button>
        </div>
      ) : (
        actions || null
      )}
    </Form>
  );
}

SchemaForm.useForm = Form.useForm;
SchemaForm.evalCondition = evalCondition;
SchemaForm.validateSchema = (schema, opts = {}) => validateSchema(schema, { types: [...FIELD_TYPES, ...Object.keys(opts.widgets ?? {})], ...opts });
SchemaForm.FIELD_TYPES = FIELD_TYPES;

export default SchemaForm;
