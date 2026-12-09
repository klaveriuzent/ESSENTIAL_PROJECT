/*
 * Avatar colors and initials, shared by every framework layer: the same name always gets the same
 * gradient and initials, in the React Avatar and in the elements that draw avatars (<eui-chat>,
 * <eui-conversations>).
 */

/** Name of a built-in gradient (AVATAR_GRADIENTS). */
export type AvatarGradientName = 'ocean' | 'sunset' | 'forest' | 'grape' | 'fire' | 'lagoon' | 'berry' | 'slate';

/** Gradient pairs for variant="gradient" (light enough that white initials stay readable). */
export const AVATAR_GRADIENTS: Record<AvatarGradientName, [string, string]> = {
  ocean: ['#0ea5e9', '#4f46e5'],
  sunset: ['#f97316', '#db2777'],
  forest: ['#10b981', '#0f766e'],
  grape: ['#8b5cf6', '#c026d3'],
  fire: ['#f59e0b', '#dc2626'],
  lagoon: ['#06b6d4', '#2563eb'],
  berry: ['#ec4899', '#7c3aed'],
  slate: ['#64748b', '#1e293b'],
};

const GRADIENT_NAMES = Object.keys(AVATAR_GRADIENTS) as AvatarGradientName[];

/** The same text always gets the same gradient, so a person keeps their color everywhere. */
export function pickGradient(seed: unknown): [string, string] {
  const text = String(seed ?? '');
  let h = 0;
  for (const ch of text) h = (h * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
  return AVATAR_GRADIENTS[GRADIENT_NAMES[h % GRADIENT_NAMES.length]];
}

/** The background of a gradient avatar for `seed`. */
export const gradientBackground = (seed: unknown): string => {
  const [a, b] = pickGradient(seed);
  return `linear-gradient(135deg, ${a}, ${b})`;
};

/** Initials of a name: the first letters of its first two words, upper case ("Rina Wati" -> "RW"). */
export const initialsOf = (name = ''): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

/** Classes of a round avatar of `size` pixels with an image or initials (font size set inline). */
export const AVATAR_ROUND = 'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary font-semibold text-white select-none';
