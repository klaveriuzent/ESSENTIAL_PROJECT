import { useContext, useEffect, useMemo, useRef } from 'react';
import notification from '../Notification/Notification.jsx';
import { ConfigContext, ThemeVarsContext, mergeLocale } from './context.js';
import { setDetachedIcons } from './icons.js';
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
 * @param {object} icons               replacements for the icons drawn inside the components, keyed by
 *                                     built-in name: { ChevronDown: MyChevron, X: MyClose, ... }. Each is a
 *                                     component that gets the same props as a built-in icon (className,
 *                                     size, strokeWidth, aria-hidden, other SVG attributes). Define them
 *                                     once (module level), not inline. Nested providers merge per name;
 *                                     a component's own icon props (suffixIcon, expandIcon, ...) still win.
 */
export default function ConfigProvider({ locale, componentSize, componentDisabled, variant, theme, icons: iconsProp, children }) {
  const parent = useContext(ConfigContext);
  const icons = useStableMap(iconsProp);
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
    if (icons) next.icons = { ...parent.icons, ...icons };
    return next;
  }, [parent, locale, componentSize, componentDisabled, variant, theme, icons]);

  // notifications render in their own root, outside this tree: hand them their texts directly
  const notificationLocale = value.locale?.Notification;
  useEffect(() => {
    if (notificationLocale) notification.config({ locale: notificationLocale });
  }, [notificationLocale]);
  // message, notification and Modal.confirm also render in their own roots
  const ownIcons = icons ? value.icons : null;
  useEffect(() => {
    if (ownIcons) setDetachedIcons(ownIcons);
  }, [ownIcons]);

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

/** The same object while its entries stay the same, so an inline `icons={{ X: MyClose }}` does not re-render every consumer. */
function useStableMap(map) {
  const ref = useRef(map);
  const prev = ref.current;
  if (prev !== map && !shallowEqual(prev, map)) ref.current = map;
  return ref.current;
}

function shallowEqual(a, b) {
  if (!a || !b) return a === b;
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => a[k] === b[k]);
}

ConfigProvider.useConfig = () => useContext(ConfigContext);
