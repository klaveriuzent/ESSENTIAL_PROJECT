// Compiled with `tsc --strict --noEmit` by tests/core/core.test.js: an app written in strict TypeScript
// must be able to use the core package without errors.
import {
  applyFilters,
  BREAKPOINTS,
  computeTax,
  cx,
  enUS,
  escapeLayer,
  evalCondition,
  FIELD_SIZES,
  fieldBox,
  findItem,
  findParentKeys,
  formatAmount,
  formatPercent,
  getFocusable,
  icons,
  idID,
  matchApprovalMatrix,
  mergeFilters,
  mergeLocale,
  mergeProps,
  moveFocus,
  normalizeSchema,
  openOverlay,
  parseQuery,
  pickResponsive,
  PPH_PRESETS,
  readCsv,
  resolveApprovalMatrix,
  roundAmount,
  slots,
  terbilang,
  THEME_VARS,
  themeVars,
  tw,
  unless,
  validateApprovalMatrix,
  validateFlow,
  validateSchema,
  writeXlsx,
} from '@klaveriuzent/essential-ui-core';
import type { Filter, FilterField } from '@klaveriuzent/essential-ui-core/FilterBar/filters.js';
import type { FormSchema } from '@klaveriuzent/essential-ui-core/SchemaForm/schemaForm.js';
import type { StyleObject } from '@klaveriuzent/essential-ui-core/slots.js';
import { amountOf } from '@klaveriuzent/essential-ui-core/LineItems/lineItems.js';
import { MARGIN_BOTTOM } from '@klaveriuzent/essential-ui-core/cx.js';

const classes: string = tw('px-4 py-2 rounded-md', 'p-0');
const vars: Record<string, string> = themeVars({ primary: '#7c3aed', borderRadius: 8 });
const words: string = terbilang(1500);
const tax = computeTax(1_000_000, { ppnRate: 0.11 });
const part = slots('card', { className: 'm-2', classNames: { header: 'px-0' } });
const header = part('header', 'px-4 py-2');
const merged = mergeProps({ size: 'small' }, { size: undefined });
const check = icons.Check;
const line: number = amountOf({ qty: 2, price: 5000 });

// classes and customization
const toggled: boolean = Math.random() > 0.5;
const joined: string = cx('a', false, null, undefined, toggled && 'b');
const margin: string = unless('mb-0', 'mb-5', MARGIN_BOTTOM);
const box: string = fieldBox({ status: 'error', variant: 'filled' });
const heights: string = FIELD_SIZES.large.h;
const primaryVar: string = THEME_VARS.primary;
interface CardStyle {
  color?: string;
  padding?: number;
}
const cardStyle: CardStyle = { padding: 8 };
const root = slots('card', { style: cardStyle })('root', 'rounded-md', { color: 'red' });
const rootSlot: string = root['data-slot'];
const rootStyle: StyleObject | undefined = root.style;
const extraClass: string = part.cls('extra', 'ml-auto');
const preset = mergeProps({ size: 'small' as const, bordered: true }, { size: 'large' as const });
const size: 'large' = preset.size;
const bordered: boolean = preset.bordered;
const texts = mergeLocale(enUS, { ok: 'Oke' });

// DOM helpers
declare const panel: HTMLElement;
const close: () => void = openOverlay(() => panel, { onEscape: (e: KeyboardEvent) => e.preventDefault(), lockScroll: false });
const removeLayer: () => void = escapeLayer();
const focusable: HTMLElement[] = getFocusable(panel);
declare const keyEvent: KeyboardEvent;
const moved: boolean = moveFocus(keyEvent, focusable, { horizontal: true });
const cols: number | undefined = pickResponsive({ xs: 1, md: 3 }, { xs: true, md: true }, 1);
const largest: string = BREAKPOINTS[0][0];

// business logic
const payable: number = computeTax([{ qty: 3, price: 25_000 }], { pph: '23', rounding: 'floor' }).payable;
const rowsShown: number = tax.rows.filter((r) => r.type === 'ppn').length;
const pph23: number = PPH_PRESETS['23'].rate;
const rounded: number = roundAmount(1234.5, 'ceil');
const money: string = formatAmount(12_450_000, { numberLocale: 'id-ID', currency: 'IDR' });
const percent: string = formatPercent(0.4567);
const wordsEn: string = terbilang(1250000.5, { lang: 'en', currency: 'rupiah', suffix: 'only' });

const matrix = {
  rules: [
    {
      match: { type: 'capex' },
      bands: [
        { from: 0, to: 10_000_000, steps: [{ title: 'Manager', approvers: ['Budi'] }] },
        { from: 10_000_000, to: null, steps: [{ title: 'Director', approvers: [{ name: 'Sari' }, { name: 'Andi' }], mode: 'any' as const }] },
      ],
    },
  ],
};
const hit = matchApprovalMatrix(matrix, { type: 'capex', amount: 25_000_000 });
const bandIndex: number = hit ? hit.bandIndex : -1;
const levels = resolveApprovalMatrix(matrix, { type: 'capex', amount: 25_000_000 });
const firstApprover: string | undefined = levels[0]?.approver.name;
const errors: number = validateApprovalMatrix(matrix).filter((i) => i.level === 'error').length;

interface PurchaseRow {
  no: string;
  status: string;
  amount: number;
}
const rows: PurchaseRow[] = [{ no: 'PO-1', status: 'pending', amount: 150_000_000 }];
const fields: FilterField<PurchaseRow>[] = [
  { key: 'no', label: 'Number' },
  { key: 'status', type: 'select', options: [{ value: 'pending', label: 'Pending' }] },
  { key: 'amount', type: 'number', getValue: (r) => r.amount },
];
const parsed = parseQuery('status pending above 100 million', fields, { lang: 'en' });
const active: Filter[] = mergeFilters([{ field: 'no', op: 'contains', value: 'PO' }], parsed.filters);
const shown: PurchaseRow[] = applyFilters(rows, active, fields, parsed.search);

const route = validateFlow({ nodes: [{ key: 'start' }, { key: 'approve', outputs: ['yes', 'no'] }], edges: [{ from: 'start', to: 'approve', fromPort: null }] });
const routeOk: boolean = route.length === 0;

const schema: FormSchema = {
  columns: 2,
  fields: [
    { name: 'type', type: 'select', options: ['capex', 'opex'] },
    { name: 'amount', type: 'currency', requiredWhen: { field: 'type', eq: 'capex' } },
    { name: 'reason', visibleWhen: { any: [{ field: 'amount', gt: 1000 }, { not: { field: 'type' } }] } },
  ],
};
const sections: number = normalizeSchema(schema).sections.length;
const problems: string[] = validateSchema(schema, { types: ['text', 'select', 'currency'] }).map((p) => p.code);
const visible: boolean = evalCondition({ field: 'amount', gte: 500 }, { amount: 700 });

const menu = [{ key: 'po', label: 'Purchasing', children: [{ key: 'po-list', label: 'PO list' }] }];
const parents: string[] | null = findParentKeys(menu, 'po-list');
const item = findItem(menu, 'po-list');

const csv: string[][] = readCsv('a;b\n1;2');
const file: Promise<Uint8Array> = writeXlsx([{ name: 'PO', rows: [['No', 'Amount'], ['PO-1', 1500], ['PO-2', new Date()]], header: true, columns: [{ width: 18 }] }]);

export const used = [
  classes, vars, words, tax, header, merged, check, line, enUS, idID,
  joined, margin, box, heights, primaryVar, rootSlot, rootStyle, extraClass, size, bordered, texts,
  close, removeLayer, moved, cols, largest,
  payable, rowsShown, pph23, rounded, money, percent, wordsEn,
  bandIndex, firstApprover, errors, shown, routeOk, sections, problems, visible, parents, item, csv, file,
];
