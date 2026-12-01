/*
 * Validation rules of Form.Item: required, type (email / url / number), len, min,
 * max, pattern, whitespace, validator, and rule functions ({ getFieldValue }) => rule.
 */

export const isEmpty = (v) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_RE = /^https?:\/\/\S+$/i;

/** Runs the rules of one field; resolves to a list of error messages. */
export async function runRules(rules = [], value, label, allValues) {
  const name = typeof label === 'string' ? label : 'This field';
  const errors = [];
  for (const rule of rules) {
    const r = typeof rule === 'function' ? rule({ getFieldValue: (n) => allValues[n] }) : rule;
    const msg = (fallback) => r.message ?? fallback;
    if (r.required && (isEmpty(value) || (r.whitespace && typeof value === 'string' && !value.trim()))) {
      errors.push(msg(`${name} is required`));
      continue;
    }
    // Type / length / pattern checks only apply to filled values; a validator always runs 
    if (!isEmpty(value)) {
      const len = typeof value === 'number' ? value : value.length;
      const unit = typeof value === 'number' ? '' : ' characters';
      if (r.type === 'email' && !EMAIL.test(value)) errors.push(msg(`${name} is not a valid email`));
      else if (r.type === 'url' && !URL_RE.test(value)) errors.push(msg(`${name} is not a valid URL`));
      else if (r.type === 'number' && typeof value !== 'number') errors.push(msg(`${name} must be a number`));
      else if (r.len !== undefined && len !== r.len) errors.push(msg(`${name} must be exactly ${r.len}${unit}`));
      else if (r.min !== undefined && len < r.min) errors.push(msg(`${name} must be at least ${r.min}${unit}`));
      else if (r.max !== undefined && len > r.max) errors.push(msg(`${name} cannot be longer than ${r.max}${unit}`));
      else if (r.pattern && !r.pattern.test(value)) errors.push(msg(`${name} does not match the pattern`));
    }
    if (r.validator) {
      try {
        await r.validator(r, value);
      } catch (e) {
        errors.push(r.message ?? (e instanceof Error ? e.message : String(e)));
      }
    }
  }
  return errors;
}
