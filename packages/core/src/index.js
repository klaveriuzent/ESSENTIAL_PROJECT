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
export { INPUT_PARTS, autoSizeHeight, inputAddon, inputBox, inputGroup, inputRadius, searchButton, textareaLook } from './recipes/input.js';
export { SELECT_PARTS, selectCell, selectHeaderCell, selectOption, selectRoot, selectSearch, selectSearchBox } from './recipes/select.js';
export { cellValue, columnFilter, defaultFilter, flattenOptions, gridColumns, selectPopupPosition, wantedPopupWidth } from './Select/select.js';
export { DATE_PICKER_PARTS, RANGE_PICKER_PARTS, dayCell, nativeInput, pickerClear, pickerNav, pickerRoot, pickerSuffix, popupPlacement, rangeBand, rangeCell, rangePanel, rangePreset } from './recipes/date-picker.js';
export { CARD_PARTS, cardActionsClass, cardBodyClass, cardColorVar, cardHeaderClass, cardRootLook, cardTitleClass, cardToolsClass, cardVariant } from './recipes/card.js';
export { TABS_PARTS, tabsAddClass, tabsExtraClass, tabsIndicatorClass, tabsInkStyle, tabsItemClass, tabsKeyTarget, tabsListClass, tabsMode, tabsNavClass, tabsNeighbour, tabsPanelsClass, tabsRootClass, tabsTabClass } from './recipes/tabs.js';
export { TAG_COLORS, TAG_PARTS, checkableTagLook, tagDotLook, tagLook } from './recipes/tag.js';
export { BADGE_PARTS, badgeCountText, badgeHidden, badgeIndicatorLook } from './recipes/badge.js';
export { ALERT_PARTS, ALERT_TYPES, alertBoxLook, alertCloseLook, alertDescriptionLook, alertIconLook, alertMessageLook, alertRootLook, alertSetup } from './recipes/alert.js';
export { CONFIRM_ICONS, CONFIRM_TEXT, CONFIRM_TONES, CONFIRM_WIDTH, MODAL_CLOSE_ICON, MODAL_DURATION, MODAL_Z_INDEX, confirmLook, modalLook } from './recipes/modal.js';
export { DRAWER_DURATION, DRAWER_Z_INDEX, drawerLook } from './recipes/drawer.js';
export { TABLE_ALIGN, TABLE_PARTS, TABLE_SIZES, tableBodyCellClass, tableBodyClass, tableClass, tableContainerClass, tableFilterButtonClass, tableFilterIconClass, tableFixedCellLook, tableFooterClass, tableHeadClass, tableHeaderCellClass, tableHeaderContentClass, tableLeadCellClass, tableLook, tableRowClass, tableSortIconClass, tableTitleClass } from './recipes/table.js';
export { PAGINATION_PARTS, paginationLook, paginationRootClass } from './recipes/pagination.js';
export { CHOICE_PARTS, choiceInputClass } from './recipes/choice.js';

// texts
export { mergeLocale } from './locale/merge.js';
export { idID } from './locale/id_ID.js';
export { enUS } from './locale/en_US.js';

// URL safety for attributes set from data
export { BLOCKED_URL, URL_ATTRIBUTES, isUnsafeUrl, safeUrl } from './url.js';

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
