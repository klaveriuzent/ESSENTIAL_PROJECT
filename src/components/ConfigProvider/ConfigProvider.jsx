import { useContext, useEffect, useMemo } from 'react';
import notification from '../Notification/Notification.jsx';
import { ConfigContext, ThemeVarsContext, mergeLocale } from './context.js';
import { themeVars } from './theme.js';

export { themeVars };

/**
 * Settings for every component inside: texts (locale), default size / disabled / variant of fields,
 * and theme colors. Providers nest; the inner one wins per setting, locales merge per component.
 *
 * @param {object} locale              e.g. idID / enUS from the locale packs:
 *                                     { global?: { lang, numberLocale, currency }, [ComponentName]: texts }
 * @param {'small'|'middle'|'large'} componentSize
 * @param {boolean} componentDisabled
 * @param {'outlined'|'filled'|'underlined'|'borderless'} variant
 * @param {object} theme               { primary, success, danger, ..., fontFamily } colors as CSS values;
 *                                     applied as CSS variables on a wrapper (display: contents) and on
 *                                     popups opened from inside (they render in a portal)
 */
export default function ConfigProvider({ locale, componentSize, componentDisabled, variant, theme, children }) {
  const parent = useContext(ConfigContext);
  const value = useMemo(() => {
    const next = { ...parent };
    if (locale) {
      next.locale = { ...parent.locale };
      for (const [k, v] of Object.entries(locale)) next.locale[k] = mergeLocale(parent.locale?.[k], v);
    }
    if (componentSize !== undefined) next.componentSize = componentSize;
    if (componentDisabled !== undefined) next.componentDisabled = componentDisabled;
    if (variant !== undefined) next.variant = variant;
    if (theme) next.theme = { ...parent.theme, ...theme };
    return next;
  }, [parent, locale, componentSize, componentDisabled, variant, theme]);

  // notifications render in their own root, outside this tree: hand them their texts directly
  const notificationLocale = value.locale?.Notification;
  useEffect(() => {
    if (notificationLocale) notification.config({ locale: notificationLocale });
  }, [notificationLocale]);

  const vars = useMemo(() => (theme ? themeVars(value.theme) : null), [theme, value.theme]);
  const lang = locale?.global?.lang;

  const content = (
    <ConfigContext.Provider value={value}>
      {vars ? <ThemeVarsContext.Provider value={vars}>{children}</ThemeVarsContext.Provider> : children}
    </ConfigContext.Provider>
  );
  if (!vars && !lang) return content;
  return (
    <div className="contents" style={vars ?? undefined} lang={lang}>
      {content}
    </div>
  );
}

ConfigProvider.useConfig = () => useContext(ConfigContext);
