import { createContext, useContext, useMemo } from 'react';

/**
 * App-wide settings from <ConfigProvider>: { locale, componentSize, componentDisabled, variant, theme }.
 * Plain module (no JSX) so Form/context.js and every component can read it without import cycles.
 */
export const ConfigContext = createContext({});

/** The nearest ConfigProvider's settings ({} without one). */
export const useConfig = () => useContext(ConfigContext);

const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;

/**
 * Merges locale layers left to right. Plain-object values (e.g. FilterBar `ops`, RangePicker
 * `presets`) merge one level deep, so overriding one entry keeps the others.
 */
export function mergeLocale(...layers) {
  const out = {};
  for (const layer of layers) {
    if (!layer) continue;
    for (const [k, v] of Object.entries(layer)) {
      if (v === undefined) continue;
      out[k] = isPlain(v) && isPlain(out[k]) ? { ...out[k], ...v } : v;
    }
  }
  return out;
}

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
