// Docs light / dark switch: the choice lives in localStorage and is applied as the "dark" class on
// <html>, the same class the components react to. The demo iframe (preview.html) follows it too.
const KEY = 'essential-docs-theme';

export function readTheme() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // storage blocked: fall back to the system setting
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyTheme(theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.style.colorScheme = theme;
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // not saved, still applied for this visit
  }
  applyTheme(theme);
}

/** Keeps a page (e.g. the demo iframe) in step when another tab or the docs change the theme. */
export function followTheme() {
  applyTheme(readTheme());
  window.addEventListener('storage', (e) => e.key === KEY && applyTheme(readTheme()));
}
