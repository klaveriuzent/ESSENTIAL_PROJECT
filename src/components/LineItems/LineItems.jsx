import { useEffect, useState } from 'react';
import { Plus, Trash2 } from '../../lib/icons.jsx';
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

const withKeys = (rows) => (rows ?? []).map((r) => (r.key == null ? { ...r, key: newLineKey() } : r));

/**
 * Editable line items for a purchase request / order: item, quantity, unit, unit price, and the
 * amount per line, with subtotal, discount, tax and total underneath. 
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
  disabled = false,
  onTotalsChange,
  locale: localeProp,
  className,
}) {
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

  const columns = [
    { title: locale.no, key: 'no', width: 48, align: 'center', render: (_, __, i) => <span className="text-ink/65 dark:text-ink-dark/65">{i + 1}</span> },
    {
      title: locale.item,
      dataIndex: 'item',
      render: (v, r) =>
        !editable ? (
          v
        ) : itemOptions ? (
          <Select showSearch options={itemOptions} value={v} onChange={(x) => update(r.key, { item: x })} placeholder={locale.itemPlaceholder} disabled={disabled} aria-label={locale.item} />
        ) : (
          <Input value={v ?? ''} onChange={(e) => update(r.key, { item: e.target.value })} placeholder={locale.itemPlaceholder} disabled={disabled} aria-label={locale.item} />
        ),
    },
    {
      title: locale.qty,
      dataIndex: 'qty',
      width: 110,
      align: 'right',
      render: (v, r) =>
        editable ? (
          <InputNumber value={v ?? null} min={0} controls={false} onChange={(x) => update(r.key, { qty: x })} disabled={disabled} aria-label={locale.qty} className="text-right" />
        ) : (
          formatAmount(v ?? 0, sep)
        ),
    },
    units !== undefined || !editable
      ? {
          title: locale.unit,
          dataIndex: 'unit',
          width: 120,
          render: (v, r) =>
            editable ? <Select options={unitOptions} value={v} onChange={(x) => update(r.key, { unit: x })} disabled={disabled} aria-label={locale.unit} /> : v,
        }
      : null,
    {
      title: locale.price,
      dataIndex: 'price',
      width: 180,
      align: 'right',
      render: (v, r) =>
        editable ? (
          <CurrencyInput value={v ?? null} prefix={currency || null} precision={precision} onChange={(x) => update(r.key, { price: x })} disabled={disabled} aria-label={locale.price} />
        ) : (
          money(v ?? 0)
        ),
    },
    { title: locale.amount, key: 'amount', width: 160, align: 'right', render: (_, r) => <span className="tabular-nums">{money(amountOf(r, precision))}</span> },
    editable
      ? {
          title: '',
          key: 'remove',
          width: 48,
          align: 'center',
          render: (_, r) => (
            <Button type="text" danger size="small" icon={<Trash2 />} aria-label={locale.remove} title={locale.remove} disabled={disabled} onClick={() => remove(r.key)} />
          ),
        }
      : null,
  ].filter(Boolean);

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

  // the cells are fields of their own: they must not take the Form.Item id / label meant for the whole list
  return (
    <FormItemContext.Provider value={NO_ITEM}>
      <div className={className}>
        <Table
          size="small"
          rowKey="key"
          dataSource={rows}
          columns={columns}
          pagination={false}
          // a fixed minimum instead of 'max-content': inputs have a wide natural width that would push the
          // table past its container; below 760px the table scrolls sideways instead
          scroll={{ x: 760 }}
          locale={{ emptyText: locale.empty }}
          summary={summary ? () => (
            <>
              {summaryRow(locale.subtotal, money(sum.subtotal))}
              {discount > 0 && summaryRow(`${locale.discount}${discountType === 'percent' ? ` ${Math.round(discount * 1000) / 10}%` : ''}`, `- ${money(sum.discount)}`)}
              {taxRate > 0 && summaryRow(taxLabel ?? `${locale.tax} ${Math.round(taxRate * 1000) / 10}%`, money(sum.tax))}
              {summaryRow(locale.total, money(sum.total), true)}
            </>
          ) : undefined}
        />
        {editable && (
          <Button type="dashed" block icon={<Plus />} onClick={add} disabled={disabled} className="mt-2">
            {locale.add}
          </Button>
        )}
      </div>
    </FormItemContext.Provider>
  );
}
