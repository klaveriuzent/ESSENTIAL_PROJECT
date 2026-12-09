/*
 * Token helpers for TagInput, free of React so tests/core/taginput.test.js can run them.
 */

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Text cut at any of the separators (a new line always counts), trimmed, empty parts dropped. */
export function splitTokens(text: unknown, separators: string[] = [',']): string[] {
  const seps = [...new Set([...separators, '\n', '\r'])].filter(Boolean);
  const re = new RegExp(seps.map(escape).join('|'));
  return String(text ?? '')
    .split(re)
    .map((t) => t.trim())
    .filter(Boolean);
}

/** True when the text holds one of the separators (so it should be cut into tags right away). */
export const hasSeparator = (text: unknown, separators: string[] = [',']): boolean => [...separators, '\n'].some((s) => s && String(text).includes(s));

/** A token addTags did not add, and why. */
export interface RejectedTag {
  value: string;
  reason: 'invalid' | 'duplicate' | 'max';
  message?: string;
}

/**
 * Adds tokens to the current tags.
 * Returns { tags, added, rejected: [{ value, reason: 'invalid' | 'duplicate' | 'max' }] }.
 * validate(value) returns true (ok), false or a message string (rejected as 'invalid').
 */
export function addTags(
  current: string[] = [],
  tokens: string[] = [],
  {
    validate,
    maxCount,
    caseSensitive = false,
  }: { validate?: (value: string) => boolean | string | undefined; maxCount?: number; caseSensitive?: boolean } = {},
): { tags: string[]; added: string[]; rejected: RejectedTag[] } {
  const tags = [...current];
  const added: string[] = [];
  const rejected: RejectedTag[] = [];
  const key = (v: string): string => (caseSensitive ? v : v.toLowerCase());
  const seen = new Set(tags.map(key));
  for (const value of tokens) {
    if (seen.has(key(value))) rejected.push({ value, reason: 'duplicate' });
    else if (maxCount !== undefined && tags.length >= maxCount) rejected.push({ value, reason: 'max' });
    else {
      const ok = validate ? validate(value) : true;
      if (ok !== true && ok !== undefined) rejected.push({ value, reason: 'invalid', message: typeof ok === 'string' ? ok : undefined });
      else {
        tags.push(value);
        added.push(value);
        seen.add(key(value));
      }
    }
  }
  return { tags, added, rejected };
}

/** Simple e-mail check for validate={isEmail}. */
export const isEmail = (v: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
