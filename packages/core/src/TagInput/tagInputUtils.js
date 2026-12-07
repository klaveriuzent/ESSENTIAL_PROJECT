/*
 * Token helpers for TagInput, free of React so tests/taginput.test.js can run them.
 */

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Text cut at any of the separators (a new line always counts), trimmed, empty parts dropped. */
export function splitTokens(text, separators = [',']) {
  const seps = [...new Set([...separators, '\n', '\r'])].filter(Boolean);
  const re = new RegExp(seps.map(escape).join('|'));
  return String(text ?? '')
    .split(re)
    .map((t) => t.trim())
    .filter(Boolean);
}

/** True when the text holds one of the separators (so it should be cut into tags right away). */
export const hasSeparator = (text, separators = [',']) => [...separators, '\n'].some((s) => s && String(text).includes(s));

/**
 * Adds tokens to the current tags.
 * Returns { tags, added, rejected: [{ value, reason: 'invalid' | 'duplicate' | 'max' }] }.
 * validate(value) returns true (ok), false or a message string (rejected as 'invalid').
 * @param {string[]} [current]
 * @param {string[]} [tokens]
 * @param {{ validate?: (value: string) => boolean | string, maxCount?: number, caseSensitive?: boolean }} [options]
 */
export function addTags(current = [], tokens = [], { validate, maxCount, caseSensitive = false } = {}) {
  const tags = [...current];
  const added = [];
  const rejected = [];
  const key = (v) => (caseSensitive ? v : v.toLowerCase());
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
export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
