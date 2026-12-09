// Math and code generation for the theme builder guide (plain .js so tests/docs/themeBuilder.test.js can run it).

/** '#0d6efd' / '#0df' -> { r, g, b } (0-255), or null. */
export function hexToRgb(hex) {
  const m = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(String(hex ?? '').trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
}

/** Relative luminance (WCAG 2.x). */
export function luminance({ r, g, b }) {
  const ch = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}

/** Contrast ratio of two hex colors, 1..21 (null when one cannot be read). */
export function contrast(a, b) {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  if (!x || !y) return null;
  const [l1, l2] = [luminance(x), luminance(y)].sort((p, q) => q - p);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** Mixes a hex color with white by `amount` (0..1 of white), like color-mix(in srgb). */
export function lighten(hex, amount) {
  const c = hexToRgb(hex);
  if (!c) return hex;
  const mix = (v) => Math.round(v + (255 - v) * amount);
  return `#${[mix(c.r), mix(c.g), mix(c.b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/** Mixes a hex color with black by `amount` (0..1 of black). */
export function darken(hex, amount) {
  const c = hexToRgb(hex);
  if (!c) return hex;
  const mix = (v) => Math.round(v * (1 - amount));
  return `#${[mix(c.r), mix(c.g), mix(c.b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

// theme key -> CSS variable (same names as packages/core/src/theme.css)
export const VARS = {
  primary: '--color-primary',
  secondary: '--color-secondary',
  success: '--color-success',
  info: '--color-info',
  warning: '--color-warning',
  danger: '--color-danger',
  primaryLight: '--color-primary-light',
  secondaryLight: '--color-secondary-light',
  successLight: '--color-success-light',
  infoLight: '--color-info-light',
  dangerLight: '--color-danger-light',
  primaryStrong: '--color-primary-strong',
  secondaryStrong: '--color-secondary-strong',
  successStrong: '--color-success-strong',
  dangerStrong: '--color-danger-strong',
  fontFamily: '--font-sans',
};

export const DEFAULT_THEME = {
  primary: '#0d6efd',
  secondary: '#6c757d',
  success: '#198754',
  info: '#0dcaf0',
  warning: '#ffc107',
  danger: '#dc3545',
};

// darker shades for text on a tint of the same color (tags, badges) in light mode
const STRONG_OF = { primary: 'primaryStrong', secondary: 'secondaryStrong', success: 'successStrong', danger: 'dangerStrong' };
const LIGHT_OF = { primary: 'primaryLight', secondary: 'secondaryLight', success: 'successLight', info: 'infoLight', danger: 'dangerLight' };

/** The theme plus the lighter text shades used in dark mode and the darker ones for text on tints (computed when not given). */
export function withLightShades(theme) {
  const out = { ...theme };
  for (const [base, light] of Object.entries(LIGHT_OF)) if (out[base] && !out[light]) out[light] = lighten(out[base], 0.45);
  for (const [base, strong] of Object.entries(STRONG_OF)) if (out[base] && !out[strong]) out[strong] = darken(out[base], 0.22);
  return out;
}

/** Only the keys that differ from the built-in theme (so the snippets stay short). */
export function changedKeys(theme) {
  return Object.fromEntries(Object.entries(theme).filter(([k, v]) => v && v !== DEFAULT_THEME[k]));
}

/** CSS for apps: a Tailwind @theme block (Tailwind apps) and a :root block (the prebuilt CSS). */
export function themeCss(theme) {
  const changed = changedKeys(theme);
  const full = withLightShades(changed);
  const lines = Object.entries(full)
    .filter(([k]) => VARS[k])
    .map(([k, v]) => `  ${VARS[k]}: ${k === 'fontFamily' ? v : v.toLowerCase()};`);
  if (!lines.length) return '/* the built-in theme: nothing to override */';
  return `/* Tailwind app: after @import "@klaveriuzent/essential-ui/theme.css" */\n@theme {\n${lines.join('\n')}\n}\n\n/* Prebuilt CSS (@klaveriuzent/essential-ui/style.css): */\n:root {\n${lines.join('\n')}\n}`;
}

/** The same theme as a ConfigProvider snippet (applies to one part of the app, or all of it). */
export function providerCode(theme) {
  const changed = changedKeys(theme);
  const entries = Object.entries(changed).map(([k, v]) => `${k}: '${k === 'fontFamily' ? v.replace(/'/g, '"') : v.toLowerCase()}'`);
  const themeText = entries.length ? `{ ${entries.join(', ')} }` : '{}';
  return `import { ConfigProvider, idID } from '@klaveriuzent/essential-ui';\n\nexport default function App() {\n  return (\n    <ConfigProvider theme={${themeText}} locale={idID}>\n      {/* the app */}\n    </ConfigProvider>\n  );\n}`;
}

/**
 * Contrast checks for the main color: white text on the primary color (buttons) and the primary
 * color as text on white (links). WCAG asks 4.5:1 for normal text.
 */
export function contrastChecks(theme) {
  const p = theme.primary ?? DEFAULT_THEME.primary;
  const light = withLightShades({ primary: p }).primaryLight;
  return [
    { key: 'onPrimary', ratio: contrast('#ffffff', p) },
    { key: 'primaryOnWhite', ratio: contrast(p, '#ffffff') },
    { key: 'lightOnDark', ratio: contrast(light, '#212529') },
  ].map((c) => ({ ...c, ok: c.ratio !== null && c.ratio >= 4.5 }));
}
