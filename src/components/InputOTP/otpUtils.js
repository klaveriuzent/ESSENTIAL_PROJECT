/*
 * Character handling for InputOTP, kept free of React so tests/otp.test.js can run it.
 */

const PATTERNS = {
  numeric: /[0-9]/,
  alphanumeric: /[0-9a-z]/i,
  alphabetic: /[a-z]/i,
};

/** Characters of `text` that the type allows, in order (spaces, dashes and other noise dropped). */
export function cleanChars(text, type = 'numeric', formatter) {
  const re = PATTERNS[type] ?? PATTERNS.alphanumeric;
  const chars = [...String(text ?? '')].filter((c) => re.test(c));
  return formatter ? chars.map(formatter) : chars;
}

/** A value string as one character per box ('' for an empty box). */
export function toCells(value, length) {
  const chars = [...String(value ?? '')].slice(0, length);
  return Array.from({ length }, (_, i) => chars[i] ?? '');
}

/**
 * Writes `chars` into the boxes starting at `index` (typing one character or pasting several).
 * Returns { cells, focus } with the box to focus next.
 */
export function fillFrom(cells, index, chars) {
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
export function toValue(cells) {
  const firstEmpty = cells.indexOf('');
  return (firstEmpty === -1 ? cells : cells.slice(0, firstEmpty)).join('');
}
