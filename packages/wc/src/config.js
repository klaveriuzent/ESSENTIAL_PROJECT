/*
 * App-wide settings for the elements, the counterpart of React's <ConfigProvider>:
 *   configure({ components: { Button: { shape: 'round' } }, locale: idID, theme: { primary: '#7c3aed' } })
 * or, for one part of the page, <eui-config-provider> (see config-provider.js). The settings of the
 * nearest provider sit on top of the global ones; the props given on an element still win.
 */
import { mergeLocale } from '@klaveriuzent/essential-ui-core/locale/merge.js';
import { mergeProps } from '@klaveriuzent/essential-ui-core/slots.js';
import { themeVars } from '@klaveriuzent/essential-ui-core/theme.js';

/**
 * @typedef {object} EuiConfig
 * @property {Record<string, Record<string, any>>} [components]  default props per component name ('Button', 'Card', ...)
 * @property {Record<string, any>} [locale]  texts per component, e.g. idID / enUS from the core package
 * @property {Record<string, string | number>} [theme]  theme tokens (primary, borderRadius, spacing, ...)
 * @property {'small'|'middle'|'large'} [componentSize]  default size of fields and buttons
 */

/** @type {Required<Pick<EuiConfig, 'components' | 'locale'>> & EuiConfig} */
const globalConfig = { components: {}, locale: {} };

/** Connected elements, so a configure() call updates the page. */
export const live = new Set();

/**
 * Merges settings into the global configuration and re-renders every element on the page.
 * @param {EuiConfig} config
 */
export function configure(config) {
  if (config.components) {
    for (const [name, preset] of Object.entries(config.components)) {
      globalConfig.components[name] = mergeProps(globalConfig.components[name], preset);
    }
  }
  if (config.locale) {
    for (const [name, texts] of Object.entries(config.locale)) globalConfig.locale[name] = mergeLocale(globalConfig.locale[name], texts);
  }
  if (config.componentSize !== undefined) globalConfig.componentSize = config.componentSize;
  if (config.theme) globalConfig.theme = { ...globalConfig.theme, ...config.theme };
  if (config.theme && typeof document !== 'undefined') {
    for (const [name, value] of Object.entries(themeVars(config.theme))) document.documentElement.style.setProperty(name, value);
  }
  for (const el of live) /** @type {any} */ (el).requestUpdate?.();
}

/** The current global settings (read-only view). */
export const getConfig = () => globalConfig;

/**
 * Settings for one element: the global ones with every <eui-config-provider> around it on top
 * (inner providers win). `theme` holds the merged theme tokens, for popups that render outside the
 * provider (in <body>) and copy themeVars(theme) onto themselves.
 * A popup root in <body> may set the JS property `euiOwner` to the element it belongs to: elements
 * inside the popup (slotted content, inner buttons) then read the owner's providers.
 * @param {Element} el
 * @returns {EuiConfig & { components: Record<string, Record<string, any>>, locale: Record<string, any> }}
 */
export function configFor(el) {
  const chain = [];
  for (let n = el.parentElement; n; n = /** @type {any} */ (n).euiOwner ?? n.parentElement) if (n.localName === 'eui-config-provider') chain.unshift(n);
  let out = globalConfig;
  for (const provider of chain) {
    const own = /** @type {any} */ (provider).config;
    if (!own) continue;
    out = { ...out, components: { ...out.components }, locale: { ...out.locale }, theme: own.theme ? { ...out.theme, ...own.theme } : out.theme };
    for (const [name, preset] of Object.entries(own.components ?? {})) out.components[name] = mergeProps(out.components[name], preset);
    for (const [name, texts] of Object.entries(own.locale ?? {})) out.locale[name] = mergeLocale(out.locale[name], texts);
    if (own.componentSize !== undefined) out.componentSize = own.componentSize;
  }
  return out;
}
