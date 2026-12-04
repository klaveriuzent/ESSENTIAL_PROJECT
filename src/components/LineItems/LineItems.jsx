import { Fragment, useEffect, useRef, useState } from 'react';
import { Plus, Trash2 } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx } from '../../lib/cx.js';
import Button from '../Button/Button.jsx';
import CurrencyInput from '../CurrencyInput/CurrencyInput.jsx';
import { formatAmount } from '../CurrencyInput/currency.js';
import { useFormatLocale } from '../ConfigProvider/context.js';
import Input from '../Input/Input.jsx';
import InputNumber from '../InputNumber/InputNumber.jsx';
import Select from '../Select/Select.jsx';
import { FormItemContext } from '../Form/context.js';
import Table from '../Table/Table.jsx';
import { amountOf, newLineKey, totals } from './lineItems.js';
import { useComponentLocale } from '../ConfigProvider/context.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Plus, Trash2 };

const DEFAULT_LOCALE = {
  no: 'No',
  item: 'Item',
  qty: 'Qty',
  unit: 'Unit',
  price: 'Unit price',
  amount: 'Amount',
  add: 'Add item',
  remove: 'Remove line',
  subtotal: 'Subtotal',
  discount: 'Discount',
  tax: 'Tax',
  total: 'Total',
  itemPlaceholder: 'Item name',
  empty: 'No items yet',
};

/** Container width (px) under which layout="auto" shows the lines stacked instead of as a table. */
const STACK_BELOW = 560;
/** Least width of the item column in the table, so item names stay readable. */
const ITEM_MIN = 240;

/** True while the element is narrower than `below` (no ResizeObserver: false). */
const useNarrow = (ref, below, enabled) => {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < below));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, below, enabled]);
  return enabled && narrow;
};

const withKeys = (rows) => (rows ?? []).map((r) => (r.key == null ? { ...r, key: newLineKey() } : r));

/**
 * Editable line items for a purchase request / order: item, quantity, unit, unit price, and the
 * amount per line, with subtotal, discount, tax and total underneath. In the table the item column
 * keeps at least 240px and long names wrap; in a narrow container (under 560px, e.g. a phone) each
 * line becomes a stacked block with its fields under the item name.
 *
 * @param {{key?, item?, qty?, unit?, price?}[]} value / defaultValue   the lines; give each a stable `key`
 *        (lines passed to onChange already have one), so inputs keep focus while typing
 * @param {(rows) => void} onChange          every edit, with all lines
 * @param {string[]|{label,value}[]} units   unit choices; without it the unit is free text
 * @param {{label,value}[]} itemOptions      item choices (searchable Select); without it the item is free text
 * @param {number} taxRate                   e.g. 0.11 for PPN 11%; 0 hides the tax row
 * @param {ReactNode} taxLabel               default `Tax ${taxRate * 100}%`
 * @param {number} discount / discountType   'amount' (default) or 'percent' (0.05 = 5%); 0 hides the row
 * @param {string} currency                  prefix of money values, default "Rp"
 * @param {number} precision                 decimal places of money, default 0
 * @param {boolean} readOnly                 show the values as text, without inputs or the add button
 * @param {'auto'|'table'|'stacked'} layout   auto (default): stacked under 560px container width, else table
 * @param {boolean} summary                  false hides the subtotal / tax / total rows (e.g. when a TaxSummary shows them)
 * @param {(totals) => void} onTotalsChange  { subtotal, discount, tax, total } whenever they change
 * @param {object} locale                    override texts
 */
const NO_ITEM = {};

export default function LineItems({
  value,
  defaultValue,
  onChange,
  units,
  itemOptions,
  taxRate = 0,
  taxLabel,
  discount = 0,
  discountType = 'amount',
  currency: currencyProp,
  precision = 0,
  readOnly = false,
  summary = true,
  layout = 'auto',
  disabled = false,
  onTotalsChange,
  locale: localeProp,
  className,
}) {
  const { Plus, Trash2 } = useIcons(ICONS);
  const locale = useComponentLocale('LineItems', DEFAULT_LOCALE, localeProp);
  const [inner, setInner] = useState(() => withKeys(defaultValue ?? [{}]));
  const rows = value !== undefined ? withKeys(value) : inner;
  const set = (next) => {
    if (value === undefined) setInner(next);
    onChange?.(next);
  };
  const update = (key, patch) => set(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const remove = (key) => set(rows.filter((r) => r.key !== key));
  const add = () => set([...rows, { key: newLineKey(), qty: 1 }]);

  const fmt = useFormatLocale();
  const currency = currencyProp === undefined ? (fmt.currencySymbol ?? 'Rp') : currencyProp;
  const sep = { group: fmt.groupSeparator ?? '.', decimal: fmt.decimalSeparator ?? ',' };
  const money = (n) => `${currency ? `${currency} ` : ''}${formatAmount(n, { precision, ...sep })}`;
  const sum = totals(rows, { taxRate, discount, discountType, precision });
  const editable = !readOnly;
  useEffect(() => {
    onTotalsChange?.(sum);
  }, [sum.subtotal, sum.discount, sum.tax, sum.total]); // eslint-disable-line react-hooks/exhaustive-deps -- report only when a number changes
  const unitOptions = units?.map((u) => (typeof u === 'object' ? u : { label: u, value: u }));
  const showUnit = units !== undefined || !editable;
  const boxRef = useRef(null);
  const narrow = useNarrow(boxRef, STACK_BELOW, layout === 'auto');
  const stacked = layout === 'stacked' || (layout === 'auto' && narrow);

  // one renderer per field, shared by the table and the stacked layout
  const itemField = (v, r) =>
    !editable ? (
      <span className="break-words">{v}</span>
    ) : itemOptions ? (
      <Select showSearch options={itemOptions} value={v} onChange={(x) => update(r.key, { item: x })} placeholder={locale.itemPlaceholder} disabled={disabled} aria-label={locale.item} className="w-full" />
    ) : (
      <Input value={v ?? ''} onChange={(e) => update(r.key, { item: e.target.value })} placeholder={locale.itemPlaceholder} disabled={disabled} aria-label={locale.item} />
    );
  const qtyField = (v, r) =>
    editable ? (
      <InputNumber value={v ?? null} min={0} controls={false} onChange={(x) => update(r.key, { qty: x })} disabled={disabled} aria-label={locale.qty} className="w-full text-right" />
    ) : (
      formatAmount(v ?? 0, sep)
    );
  const unitField = (v, r) =>
    editable ? <Select options={unitOptions} value={v} onChange={(x) => update(r.key, { unit: x })} disabled={disabled} aria-label={locale.unit} className="w-full" /> : v;
  const priceField = (v, r) =>
    editable ? (
      <CurrencyInput value={v ?? null} prefix={currency || null} precision={precision} onChange={(x) => update(r.key, { price: x })} disabled={disabled} aria-label={locale.price} />
    ) : (
      money(v ?? 0)
    );
  const removeButton = (r) => (
    <Button type="text" danger size="small" icon={<Trash2 />} aria-label={locale.remove} title={locale.remove} disabled={disabled} onClick={() => remove(r.key)} />
  );

  // an input's natural width would widen its column past `width` (the table lays out by content):
  // pin the field to the column width, so the room left goes to the item column
  const fit = (width, render) => (editable ? (v, r) => <div style={{ width: width - 16 }}>{render(v, r)}</div> : render);
  const columns = [
    { title: locale.no, key: 'no', width: 48, align: 'center', render: (_, __, i) => <span className="text-ink/65 dark:text-ink-dark/65">{i + 1}</span> },
    // no width: the item column takes the room the others leave, at least ITEM_MIN (see tableMin)
    { title: locale.item, dataIndex: 'item', render: (v, r) => <div style={{ minWidth: ITEM_MIN - 16 }}>{itemField(v, r)}</div> },
    { title: locale.qty, dataIndex: 'qty', width: 96, align: 'right', render: fit(96, qtyField) },
    showUnit ? { title: locale.unit, dataIndex: 'unit', width: 112, render: fit(112, unitField) } : null,
    { title: locale.price, dataIndex: 'price', width: 168, align: 'right', render: fit(168, priceField) },
    { title: locale.amount, key: 'amount', width: 152, align: 'right', render: (_, r) => <span className="tabular-nums">{money(amountOf(r, precision))}</span> },
    editable ? { title: '', key: 'remove', width: 48, align: 'center', render: (_, r) => removeButton(r) } : null,
  ].filter(Boolean);

  // below this the table scrolls sideways instead of squeezing the item column
  const tableMin = columns.reduce((w, c) => w + (c.width ?? ITEM_MIN), 0);
  const labelSpan = columns.length - (editable ? 2 : 1);
  const summaryRow = (label, amount, strong) => (
    <Table.Summary.Row>
      <Table.Summary.Cell colSpan={labelSpan} align="right" className={cx(!strong && 'font-normal text-ink/70 dark:text-ink-dark/70')}>
        {label}
      </Table.Summary.Cell>
      <Table.Summary.Cell align="right" className={cx('tabular-nums', strong ? 'text-base' : 'font-normal')}>
        {amount}
      </Table.Summary.Cell>
      {editable && <Table.Summary.Cell />}
    </Table.Summary.Row>
  );

  const summaryLines = [
    { key: 'subtotal', label: locale.subtotal, amount: money(sum.subtotal) },
    discount > 0 && { key: 'discount', label: `${locale.discount}${discountType === 'percent' ? ` ${Math.round(discount * 1000) / 10}%` : ''}`, amount: `- ${money(sum.discount)}` },
    taxRate > 0 && { key: 'tax', label: taxLabel ?? `${locale.tax} ${Math.round(taxRate * 1000) / 10}%`, amount: money(sum.tax) },
    { key: 'total', label: locale.total, amount: money(sum.total), strong: true },
  ].filter(Boolean);

  const fieldLabel = 'mb-0.5 block text-xs text-ink/65 dark:text-ink-dark/65';
  const stackedView = (
    <>
      {rows.length === 0 ? (
        <div className="rounded-lg border border-line px-3 py-6 text-center text-sm text-ink/65 dark:border-line-dark dark:text-ink-dark/65">{locale.empty}</div>
      ) : (
        <ol className="divide-y divide-line rounded-lg border border-line dark:divide-line-dark dark:border-line-dark">
          {rows.map((r, i) => (
            <li key={r.key} className="flex gap-2 p-3">
              <span className={cx('w-5 shrink-0 text-sm text-ink/65 tabular-nums dark:text-ink-dark/65', editable && 'pt-1.5')}>{i + 1}</span>
              <div className="grid min-w-0 flex-1 gap-2">
                <div className={cx('min-w-0', !editable && 'font-medium')}>{itemField(r.item, r)}</div>
                {editable ? (
                  <div className={cx('grid gap-2', showUnit ? 'grid-cols-2' : 'grid-cols-1')}>
                    <div>
                      <span className={fieldLabel} aria-hidden="true">
                        {locale.qty}
                      </span>
                      {qtyField(r.qty, r)}
                    </div>
                    {showUnit && (
                      <div>
                        <span className={fieldLabel} aria-hidden="true">
                          {locale.unit}
                        </span>
                        {unitField(r.unit, r)}
                      </div>
                    )}
                    <div className={cx(showUnit && 'col-span-2')}>
                      <span className={fieldLabel} aria-hidden="true">
                        {locale.price}
                      </span>
                      {priceField(r.price, r)}
                    </div>
                  </div>
                ) : (
                  <div className="text-sm text-ink/70 tabular-nums dark:text-ink-dark/70">
                    {qtyField(r.qty, r)}
                    {showUnit && r.unit ? ` ${r.unit}` : ''} × {priceField(r.price, r)}
                  </div>
                )}
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="text-ink/65 dark:text-ink-dark/65">{locale.amount}</span>
                  <span className="font-medium tabular-nums">{money(amountOf(r, precision))}</span>
                </div>
              </div>
              {editable && <div className="-mr-1 shrink-0">{removeButton(r)}</div>}
            </li>
          ))}
        </ol>
      )}
      {summary && (
        <dl className="mt-2 grid gap-1 px-3 text-sm">
          {summaryLines.map((l) => (
            <div key={l.key} className={cx('flex items-baseline justify-between gap-4', l.strong && 'border-t border-line pt-1.5 dark:border-line-dark')}>
              <dt className={cx(l.strong ? 'font-semibold' : 'text-ink/70 dark:text-ink-dark/70')}>{l.label}</dt>
              <dd className={cx('tabular-nums', l.strong && 'text-base font-semibold')}>{l.amount}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );

  const tableView = (
    <Table
      size="small"
      rowKey="key"
      dataSource={rows}
      columns={columns}
      pagination={false}
      // a fixed minimum instead of 'max-content': inputs have a wide natural width that would push the
      // table past its container; below it the table scrolls sideways
      scroll={{ x: tableMin }}
      locale={{ emptyText: locale.empty }}
      summary={
        summary
          ? () => (
              <>
                {summaryLines.map((l) => (
                  <Fragment key={l.key}>{summaryRow(l.label, l.amount, l.strong)}</Fragment>
                ))}
              </>
            )
          : undefined
      }
    />
  );

  // the cells are fields of their own: they must not take the Form.Item id / label meant for the whole list
  return (
    <FormItemContext.Provider value={NO_ITEM}>
      {/* w-full min-w-0: inside a flex row (a Form.Item) the table must not stretch the field past its column */}
      <div ref={boxRef} className={cx('w-full min-w-0', className)}>
        {stacked ? stackedView : tableView}
        {editable && (
          <Button type="dashed" block icon={<Plus />} onClick={add} disabled={disabled} className="mt-2">
            {locale.add}
          </Button>
        )}
      </div>
    </FormItemContext.Provider>
  );
}
