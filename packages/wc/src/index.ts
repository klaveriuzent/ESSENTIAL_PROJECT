/*
 * ESSENTIAL UI Web Components: importing this module registers every <eui-*> element.
 *   import '@klaveriuzent/essential-ui-wc';
 *   import { configure } from '@klaveriuzent/essential-ui-wc';
 * One element on its own: import '@klaveriuzent/essential-ui-wc/button.js';
 * Without a bundler: <script type="module" src=".../essential-ui-wc/dist/essential-ui-wc.js"></script>
 * and <link rel="stylesheet" href=".../essential-ui-wc/dist/style.css">.
 */
export { configure, getConfig } from './config.ts';
export type { ComponentPreset, ComponentTexts, EuiConfig, ResolvedConfig, Theme } from './config.ts';
export { EuiElement } from './base.ts';
export type { CloseDetail, ElementProps, EventDefs, HostProps, OpenChangeDetail, PartClassNames, PartStyles, PropDef, PropDefs, PropType } from './base.ts';
export { h, setAttrs, setStyle, svgIcon } from './dom.ts';
export type { AttrValue, Child, HProps, IconShapes, StyleMap, SvgIconOptions } from './dom.ts';
export { icon, iconNames, iconShapes } from './icons.ts';
export { EuiConfigProvider } from './config-provider.ts';
export { EuiButton } from './button.ts';
export { EuiDatePicker } from './date-picker.ts';
export { EuiRangePicker } from './range-picker.ts';
export { EuiCard } from './card.ts';
export { EuiTabs } from './tabs.ts';
export { EuiModal, modal } from './modal.ts';
export { EuiDrawer } from './drawer.ts';
export { EuiAlert } from './alert.ts';
export { EuiBadge } from './badge.ts';
export { EuiRibbon } from './ribbon.ts';
export { EuiCompare } from './compare.ts';
export { EuiCheckableTag, EuiTag } from './tag.ts';
export { EuiInput, EuiInputPassword, EuiInputSearch } from './input.ts';
export { EuiTextarea } from './textarea.ts';
export { EuiSelect } from './select.ts';
export { EuiTable } from './table.ts';
export { EuiAnchor } from './anchor.ts';
export { EuiBackground } from './background.ts';
export { EuiChat } from './chat.ts';
export { EuiCodeBlock } from './code-block.ts';
export { EuiConversations } from './conversations.ts';
