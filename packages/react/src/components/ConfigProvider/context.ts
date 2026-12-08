import { createContext, useContext, useMemo } from 'react';
import type { CSSProperties } from 'react';
import { mergeLocale } from '@klaveriuzent/essential-ui-core/locale/merge.js';
import type { LocalePack, WithLocaleLinks } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';
import type { enUS } from '@klaveriuzent/essential-ui-core/locale/en_US.js';
import type { Theme } from '@klaveriuzent/essential-ui-core/theme.js';
import type { IconComponent, IconName } from '../../lib/icons.tsx';

/** Size of fields (ConfigProvider componentSize, Form size, a field's own size). */
export type ComponentSize = 'small' | 'middle' | 'large';

/** Look of fields (ConfigProvider / Form / field variant). */
export type FieldVariant = 'outlined' | 'filled' | 'underlined' | 'borderless';

/** Validation status of a field. */
export type FieldStatus = 'error' | 'warning';

/**
 * Theme colors as CSS values, and shape / density. Numbers are pixels. A color left out keeps the
 * built-in one; *Light (dark mode) and *Strong (text on a tint of the same color) shades are worked out
 * from the base color when left out.
 */
export interface ThemeConfig {
  primary?: string;
  secondary?: string;
  success?: string;
  info?: string;
  warning?: string;
  danger?: string;
  primaryLight?: string;
  secondaryLight?: string;
  successLight?: string;
  infoLight?: string;
  dangerLight?: string;
  primaryStrong?: string;
  secondaryStrong?: string;
  successStrong?: string;
  dangerStrong?: string;
  page?: string;
  pageDark?: string;
  surface?: string;
  surfaceDark?: string;
  sidebar?: string;
  sidebarDark?: string;
  line?: string;
  lineDark?: string;
  ink?: string;
  inkDark?: string;
  fontFamily?: string;
  /** Medium corner radius (default 0.375rem); the small, large and extra-large radii scale with it. A number is pixels */
  borderRadius?: number | string;
  radiusSm?: number | string;
  radiusMd?: number | string;
  radiusLg?: number | string;
  radiusXl?: number | string;
  /** Spacing step (default 0.25rem): heights, paddings and gaps are multiples of it. Smaller = denser. A number is pixels */
  spacing?: number | string;
  /** Height of a Badge count (default 18px), tuned for the default font */
  badgeSize?: number | string;
  /** Font size of a Badge count (default 11.5px), tuned for the default font */
  badgeFontSize?: number | string;
}

/** Number and money format shared by every component (locale.global). */
export interface LocaleGlobal {
  /** Language code put on the provider's wrapper and used for dates, e.g. 'id' */
  lang?: string;
  /** Locale for Intl number formatting, e.g. 'id-ID' */
  numberLocale?: string;
  /** Currency code, e.g. 'IDR' */
  currency?: string;
  /** Money prefix of CurrencyInput / LineItems, e.g. 'Rp' */
  currencySymbol?: string;
  /** Thousands separator of numbers and money, e.g. '.' */
  groupSeparator?: string;
  /** Decimal separator, e.g. ',' */
  decimalSeparator?: string;
}

/**
 * Texts per component (every key optional, e.g. idID / enUS or a part of them) plus the shared number
 * format. Other keys hold the texts of an app's own components (see useComponentLocale).
 */
export type Locale = Omit<LocalePack, 'global'> & { global?: LocaleGlobal } & { [component: string]: object | undefined };

/** Names of the built-in components that have texts (the keys of the locale packs, without `global`). */
export type LocaleComponentName = Exclude<keyof typeof enUS, 'global'>;

/**
 * All texts of a built-in component, as in the English pack (keys that hold another component's texts
 * or a setting typed as what they hold): useComponentLocale returns this.
 */
export type ComponentLocale<N extends LocaleComponentName> = WithLocaleLinks<N, (typeof enUS)[N]>;

/** What a component's `locale` prop (and ConfigProvider locale[name]) takes: any part of its texts. */
export type ComponentLocaleProp<N extends LocaleComponentName> = NonNullable<LocalePack[N]>;

/** Replacements for the built-in icons, keyed by built-in icon name (ConfigProvider `icons`). */
export type IconsConfig = Partial<Record<IconName, IconComponent>>;

// ---------- ConfigProvider `components`: default props per component, derived from the exports of
// src/components/index.ts (type-only, so no import cycle at runtime). A component's preset is a
// Partial of its props; members such as Input.TextArea or Form.Item are keyed 'Input.TextArea'.

type Exports = typeof import('../index.ts');

/** The props of a component (a function that takes props); never for anything else. */
type PropsOf<C> = C extends (props: infer P, ...rest: never[]) => unknown ? (P extends object ? P : never) : never;

/** Exported names that are not components with presets. */
type NoPreset = 'ConfigProvider' | `${string}Icon`;

/** [preset key, props] for an export and for each of its capitalized members (Input.TextArea, Form.Item, ...). */
type PresetEntry<K extends string, C> = K extends NoPreset
  ? never
  : K extends Capitalize<K>
    ? ([PropsOf<C>] extends [never] ? never : [K, PropsOf<C>]) | MemberEntry<K, C>
    : never;

type MemberEntry<K extends string, C> = {
  [S in keyof C & string]: S extends Capitalize<S> ? ([PropsOf<C[S]>] extends [never] ? never : [`${K}.${S}`, PropsOf<C[S]>]) : never;
}[keyof C & string];

type PresetEntries = { [K in keyof Exports & string]: PresetEntry<K, Exports[K]> }[keyof Exports & string];

/**
 * Default props per component, keyed by component name: { Button: { shape: 'round' }, 'Input.TextArea': {...} }.
 * The props given where a component is used still win; className, style, classNames and styles merge.
 */
export type ComponentsConfig = { [E in PresetEntries as E[0]]?: Partial<E[1]> };

/** A preset key of ConfigProvider `components` ('Button', 'Input.TextArea', ...). */
export type ComponentPresetName = keyof ComponentsConfig;

/** The settings a ConfigProvider hands down (useConfig()). Every key is optional: none without a provider. */
export interface ConfigValue {
  locale?: Locale;
  componentSize?: ComponentSize;
  componentDisabled?: boolean;
  variant?: FieldVariant;
  theme?: ThemeConfig;
  icons?: IconsConfig;
  components?: ComponentsConfig;
}

// the theme must stay something the core themeVars() takes (a type error here otherwise)
type ThemeFits<T extends Theme> = T;
type _CheckTheme = ThemeFits<ThemeConfig>;

/**
 * App-wide settings from <ConfigProvider>: { locale, componentSize, componentDisabled, variant, theme }.
 * Plain module (no JSX) so Form/context.js and every component can read it without import cycles.
 */
export const ConfigContext = createContext<ConfigValue>({});

/** The nearest ConfigProvider's settings ({} without one). */
export const useConfig = (): ConfigValue => useContext(ConfigContext);

// mergeLocale lives in the core package (shared by every framework layer)
export { mergeLocale } from '@klaveriuzent/essential-ui-core/locale/merge.js';

/** A locale entry read by name (built-in or an app's own component). */
const localeOf = (locale: Locale | undefined, name: string): Record<string, unknown> | undefined =>
  (locale as Record<string, Record<string, unknown> | undefined> | undefined)?.[name];

/**
 * A component's texts: its English defaults, overridden by the ConfigProvider locale for that
 * component (locale[name]), overridden by the component's own `locale` prop.
 *   const locale = useComponentLocale('DiffViewer', DEFAULT_LOCALE, props.locale);
 * For a built-in component the texts are typed from the English pack (ComponentLocale<'DiffViewer'>);
 * an app's own component gets the type of its defaults.
 */
export function useComponentLocale<N extends LocaleComponentName>(
  name: N,
  defaults: ComponentLocale<N>,
  own?: ComponentLocaleProp<N> | null,
): ComponentLocale<N>;
export function useComponentLocale<T extends object>(name: string, defaults: T, own?: Partial<T> | null): T;
export function useComponentLocale(name: string, defaults: object, own?: object | null): object {
  const { locale } = useContext(ConfigContext);
  const fromConfig = localeOf(locale, name);
  return useMemo(
    () => mergeLocale(defaults as Record<string, unknown>, fromConfig, own as Record<string, unknown> | null | undefined),
    [defaults, fromConfig, own],
  );
}

/**
 * Shared formatting from the ConfigProvider locale: { lang, numberLocale, currency, currencySymbol }.
 * Empty object without a provider; components keep their own defaults then.
 */
export function useFormatLocale(): LocaleGlobal {
  const { locale } = useContext(ConfigContext);
  return locale?.global ?? {};
}

/** CSS variables of a theme ({ '--color-primary': '#7c3aed', ... }), usable as a style object. */
export type ThemeVars = CSSProperties & Record<`--${string}`, string>;

/**
 * Theme CSS variables of the nearest ConfigProvider, for popups rendered in a portal (outside the
 * provider's wrapper element): spread on the portal root's style.
 */
export const ThemeVarsContext = createContext<ThemeVars | null>(null);
export const useThemeVars = (): ThemeVars | null => useContext(ThemeVarsContext);
