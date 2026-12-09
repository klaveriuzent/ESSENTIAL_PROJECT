/*
 * Character handling for InputOTP, kept free of React so tests/core/otp.test.js can run it.
 */

/** Which characters an InputOTP accepts. */
export type OtpType = 'numeric' | 'alphanumeric' | 'alphabetic';

const PATTERNS: Record<OtpType, RegExp> = {
  numeric: /[0-9]/,
  alphanumeric: /[0-9a-z]/i,
  alphabetic: /[a-z]/i,
};

/** Characters of `text` that the type allows, in order (spaces, dashes and other noise dropped). */
export function cleanChars(text: unknown, type: OtpType | (string & {}) = 'numeric', formatter?: ((char: string) => string) | null): string[] {
  const re = PATTERNS[type as OtpType] ?? PATTERNS.alphanumeric;
  const chars = [...String(text ?? '')].filter((c) => re.test(c));
  return formatter ? chars.map(formatter) : chars;
}

/** A value string as one character per box ('' for an empty box). */
export function toCells(value: unknown, length: number): string[] {
  const chars = [...String(value ?? '')].slice(0, length);
  return Array.from({ length }, (_, i) => chars[i] ?? '');
}

/**
 * Writes `chars` into the boxes starting at `index` (typing one character or pasting several).
 * Returns { cells, focus } with the box to focus next.
 */
export function fillFrom(cells: string[], index: number, chars: Iterable<string>): { cells: string[]; focus: number } {
  const next = [...cells];
  let i = index;
  for (const c of chars) {
    if (i >= next.length) break;
    next[i] = c;
    i++;
  }
  return { cells: next, focus: Math.min(i, next.length - 1) };
}

/** The boxes as a value string: filled boxes joined, stopping at the first empty one. */
export function toValue(cells: string[]): string {
  const firstEmpty = cells.indexOf('');
  return (firstEmpty === -1 ? cells : cells.slice(0, firstEmpty)).join('');
}
