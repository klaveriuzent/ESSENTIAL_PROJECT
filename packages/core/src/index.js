/*
 * ESSENTIAL UI core: everything that does not depend on a UI framework.
 *   import { computeTax, terbilang, tw } from '@klaveriuzent/essential-ui-core';
 * Every module can also be imported on its own, e.g. '@klaveriuzent/essential-ui-core/TaxSummary/tax.js'.
 * The theme: '@klaveriuzent/essential-ui-core/theme.css' (tokens) or '.../tailwind.css' (Tailwind v4 apps).
 */

// classes and customization
export { cx, unless } from './cx.js';
export { tw } from './tw.js';
export { mergeProps, slots } from './slots.js';
export { THEME_VARS, themeVars } from './theme.js';
export { FIELD_SIZES, addonClass, fieldBox, fullWidthUnless, innerInput } from './recipes/field.js';

// texts
export { mergeLocale } from './locale/merge.js';
export { idID } from './locale/id_ID.js';
export { enUS } from './locale/en_US.js';

// DOM helpers shared by overlays and popups
export { escapeLayer, inNestedPopup, lockScroll, openLayer, openOverlay, unlockScroll } from './overlay.js';
export { getFocusable, moveFocus, trapTab } from './focus.js';
export { BREAKPOINTS, getScreens, pickResponsive, subscribeScreens } from './breakpoints.js';

// icons: [tag, attributes] shapes on a 24x24 grid, e.g. icons.Check
export * as icons from './icons.js';

// business logic
export { terbilang } from './AmountInWords/terbilang.js';
export { matchApprovalMatrix, normalizeMatrix, resolveApprovalMatrix, validateApprovalMatrix } from './ApprovalMatrix/approvalMatrix.js';
export { containsKey, findItem, findParentKeys } from './AppSidebar/menuUtils.js';
export { formatAmount, formatPercent } from './BudgetMeter/amount.js';
export { downloadBytes, readCsv, readXlsx, writeXlsx } from './xlsx/xlsx.js';
export { mergeFilters, parseQuery } from './SmartFilter/smartFilterUtils.js';
export { validateFlow } from './FlowDiagram/flow.js';
export { applyFilters } from './FilterBar/filters.js';
export { evalCondition, normalizeSchema, validateSchema } from './SchemaForm/schemaForm.js';
export { computeTax, PPH_PRESETS, roundAmount } from './TaxSummary/tax.js';
