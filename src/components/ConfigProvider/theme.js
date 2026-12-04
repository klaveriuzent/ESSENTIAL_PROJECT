// Theme colors -> CSS variables (plain .js so tests can import it).

// theme keys -> CSS variables of src/theme.css
export const THEME_VARS = {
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
  page: '--color-page',
  pageDark: '--color-page-dark',
  surface: '--color-surface',
  surfaceDark: '--color-surface-dark',
  sidebar: '--color-sidebar',
  sidebarDark: '--color-sidebar-dark',
  line: '--color-line',
  lineDark: '--color-line-dark',
  ink: '--color-ink',
  inkDark: '--color-ink-dark',
  fontFamily: '--font-sans',
};

// a brand color given without its dark-mode text shade gets a lighter mix of itself
// and a darker one for text on its own tint
const STRONG_OF = { primary: 'primaryStrong', secondary: 'secondaryStrong', success: 'successStrong', danger: 'dangerStrong' };
const LIGHT_OF = { primary: 'primaryLight', secondary: 'secondaryLight', success: 'successLight', info: 'infoLight', danger: 'dangerLight' };

/** CSS variables for a theme object ({ primary: '#7c3aed', ... }). */
export function themeVars(theme) {
  const vars = {};
  if (!theme) return vars;
  for (const [key, value] of Object.entries(theme)) {
    if (value != null && value !== '' && THEME_VARS[key]) vars[THEME_VARS[key]] = value;
  }
  for (const [base, light] of Object.entries(LIGHT_OF)) {
    if (theme[base] && !theme[light]) vars[THEME_VARS[light]] = `color-mix(in oklab, ${theme[base]} 55%, white)`;
  }
  for (const [base, strong] of Object.entries(STRONG_OF)) {
    if (theme[base] && !theme[strong]) vars[THEME_VARS[strong]] = `color-mix(in oklab, ${theme[base]} 78%, black)`;
  }
  // inline text colors (--fg-*) resolve at :root, so follow the overrides here too
  if (vars['--color-primary']) vars['--fg-primary'] = vars['--color-primary'];
  if (vars['--color-secondary']) vars['--fg-secondary'] = vars['--color-secondary'];
  if (vars['--color-success']) vars['--fg-success'] = vars['--color-success'];
  if (vars['--color-danger']) vars['--fg-danger'] = vars['--color-danger'];
  return vars;
}
