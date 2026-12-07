// Currency formatting for CurrencyInput (plain .js so node:test can check it).
// Defaults follow Indonesian rupiah: "1.250.000,50" (dot groups thousands, comma marks decimals).

/** Separators and decimals of CurrencyInput. */
export interface CurrencyFormat {
  /** Thousands separator (default '.'). */
  group?: string;
  /** Decimal separator (default ','). */
  decimal?: string;
  /** Decimal places (default 0). */
  precision?: number;
}

const DEFAULTS = { group: '.', decimal: ',', precision: 0 };

const groupDigits = (digits: string, group: string): string => digits.replace(/\B(?=(\d{3})+(?!\d))/g, group);

/** 1250000 -> "1.250.000"; null / NaN -> "". precision pads the decimals: 12.5 -> "12,50" (precision 2). */
export function formatAmount(value: number | null | undefined, options: CurrencyFormat = {}): string {
  const { group, decimal, precision } = { ...DEFAULTS, ...options };
  if (value === null || value === undefined || !Number.isFinite(value)) return '';
  const [int, dec] = Math.abs(value).toFixed(precision).split('.');
  return (value < 0 ? '-' : '') + groupDigits(int, group) + (dec ? decimal + dec : '');
}

/**
 * Cleans what the user typed and formats it as they go: "1250000" -> "1.250.000", "12,5" stays "12,5"
 * (decimals are not padded while typing). Returns the text to show and its number (null when empty).
 */
export function formatTyping(
  text: unknown,
  options: CurrencyFormat & { allowNegative?: boolean } = {},
): { text: string; value: number | null } {
  const { group, decimal, precision, allowNegative = false } = { ...DEFAULTS, ...options };
  const raw = String(text ?? '');
  const negative = allowNegative && raw.trim().startsWith('-');
  // keep digits and (when decimals are allowed) the first decimal separator
  let int = '';
  let dec = '';
  let seenDecimal = false;
  for (const ch of raw) {
    if (ch >= '0' && ch <= '9') {
      if (seenDecimal) dec += ch;
      else int += ch;
    } else if (ch === decimal && precision > 0 && !seenDecimal) {
      seenDecimal = true;
    }
  }
  int = int.replace(/^0+(?=\d)/, '');
  dec = dec.slice(0, precision);
  if (!int && !dec && !seenDecimal) return { text: negative ? '-' : '', value: null };
  const shownInt = groupDigits(int || '0', group);
  const value = Number(`${negative ? '-' : ''}${int || '0'}.${dec || '0'}`);
  return { text: (negative ? '-' : '') + shownInt + (seenDecimal ? decimal + dec : ''), value };
}

/** How many digits / decimal separators sit left of position `pos`: used to put the caret back after formatting. */
export function significantBefore(text: string, pos: number, decimal: string = DEFAULTS.decimal): number {
  let n = 0;
  for (let i = 0; i < pos && i < text.length; i++) if (/\d/.test(text[i]) || text[i] === decimal) n++;
  return n;
}

/** Position in `text` right after its n-th digit / decimal separator (the inverse of significantBefore). */
export function positionAfter(text: string, n: number, decimal: string = DEFAULTS.decimal): number {
  if (n <= 0) return text.startsWith('-') ? 1 : 0;
  let seen = 0;
  for (let i = 0; i < text.length; i++) {
    if (/\d/.test(text[i]) || text[i] === decimal) seen++;
    if (seen === n) return i + 1;
  }
  return text.length;
}
