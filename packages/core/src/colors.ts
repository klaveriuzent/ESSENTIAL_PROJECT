/** Solid background + readable text for each theme color (badges, stat tiles, ...). */
export const SOLID_COLORS = {
  primary: 'bg-primary text-white',
  secondary: 'bg-secondary text-white',
  success: 'bg-success text-white',
  danger: 'bg-danger text-white',
  warning: 'bg-warning text-ink',
  info: 'bg-info text-ink',
};

/** Preset color names as solid fills (Badge). Tag uses its own lighter tints. */
export const NAMED_SOLID_COLORS = {
  blue: 'bg-blue-500 text-white',
  geekblue: 'bg-indigo-500 text-white',
  cyan: 'bg-cyan-500 text-white',
  green: 'bg-green-500 text-white',
  lime: 'bg-lime-500 text-ink',
  yellow: 'bg-yellow-400 text-ink',
  gold: 'bg-amber-500 text-white',
  orange: 'bg-orange-500 text-white',
  volcano: 'bg-orange-600 text-white',
  red: 'bg-red-500 text-white',
  magenta: 'bg-pink-500 text-white',
  purple: 'bg-purple-500 text-white',
  gray: 'bg-gray-500 text-white',
};

/**
 * Text color that stays readable on a custom background. Only hex colors can be measured here;
 * anything else (rgb(), names) keeps white text.
 */
export function textOn(background: unknown): '#fff' | '#212529' {
  const m = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(String(background).trim());
  if (!m) return '#fff';
  const hex = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  // perceived brightness (ITU-R BT.601); light backgrounds get dark text
  return r * 0.299 + g * 0.587 + b * 0.114 > 160 ? '#212529' : '#fff';
}
