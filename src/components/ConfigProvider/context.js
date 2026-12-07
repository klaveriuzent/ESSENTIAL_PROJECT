import { createContext, useContext, useMemo } from 'react';
import { mergeLocale } from '@klaveriuzent/essential-ui-core/locale/merge.js';

/**
 * App-wide settings from <ConfigProvider>: { locale, componentSize, componentDisabled, variant, theme }.
 * Plain module (no JSX) so Form/context.js and every component can read it without import cycles.
 */
export const ConfigContext = createContext({});

/** The nearest ConfigProvider's settings ({} without one). */
export const useConfig = () => useContext(ConfigContext);

// mergeLocale lives in the core package (shared by every framework layer)
export { mergeLocale } from '@klaveriuzent/essential-ui-core/locale/merge.js';

/**
 * A component's texts: its English defaults, overridden by the ConfigProvider locale for that
 * component (locale[name]), overridden by the component's own `locale` prop.
 *   const locale = useComponentLocale('DiffViewer', DEFAULT_LOCALE, props.locale);
 */
export function useComponentLocale(name, defaults, own) {
  const { locale } = useContext(ConfigContext);
  const fromConfig = locale?.[name];
  return useMemo(() => mergeLocale(defaults, fromConfig, own), [defaults, fromConfig, own]);
}

/**
 * Shared formatting from the ConfigProvider locale: { lang, numberLocale, currency, currencySymbol }.
 * Empty object without a provider; components keep their own defaults then.
 */
export function useFormatLocale() {
  const { locale } = useContext(ConfigContext);
  return locale?.global ?? {};
}

/**
 * Theme CSS variables of the nearest ConfigProvider, for popups rendered in a portal (outside the
 * provider's wrapper element): spread on the portal root's style.
 */
export const ThemeVarsContext = createContext(null);
export const useThemeVars = () => useContext(ThemeVarsContext);
