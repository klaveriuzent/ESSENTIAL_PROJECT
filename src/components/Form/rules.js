/*
 * Validation rules of Form.Item: required, type (email / url / number), len, min,
 * max, pattern, whitespace, validator, and rule functions ({ getFieldValue }) => rule.
 */

export const isEmpty = (v) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_RE = /^https?:\/\/\S+$/i;

/** Default validation messages; Form passes its locale (ConfigProvider or the Form locale prop). */
export const RULE_MESSAGES = {
  field: 'This field',
  required: (name) => `${name} is required`,
  email: (name) => `${name} is not a valid email`,
  url: (name) => `${name} is not a valid URL`,
  number: (name) => `${name} must be a number`,
  len: (name, n, text) => `${name} must be exactly ${n}${text ? ' characters' : ''}`,
  min: (name, n, text) => `${name} must be at least ${n}${text ? ' characters' : ''}`,
  max: (name, n, text) => `${name} cannot be longer than ${n}${text ? ' characters' : ''}`,
  pattern: (name) => `${name} does not match the pattern`,
  optional: 'optional', // after the label with requiredMark="optional"
};

/** Runs the rules of one field; resolves to a list of error messages. */
export async function runRules(rules = [], value, label, allValues, messages = RULE_MESSAGES) {
  const t = { ...RULE_MESSAGES, ...messages };
  const name = typeof label === 'string' ? label : t.field;
  const errors = [];
  for (const rule of rules) {
    const r = typeof rule === 'function' ? rule({ getFieldValue: (n) => allValues[n] }) : rule;
    const msg = (fallback) => r.message ?? fallback;
    if (r.required && (isEmpty(value) || (r.whitespace && typeof value === 'string' && !value.trim()))) {
      errors.push(msg(t.required(name)));
      continue;
    }
    // Type / length / pattern checks only apply to filled values; a validator always runs 
    if (!isEmpty(value)) {
      const len = typeof value === 'number' ? value : value.length;
      const text = typeof value !== 'number';
      if (r.type === 'email' && !EMAIL.test(value)) errors.push(msg(t.email(name)));
      else if (r.type === 'url' && !URL_RE.test(value)) errors.push(msg(t.url(name)));
      else if (r.type === 'number' && typeof value !== 'number') errors.push(msg(t.number(name)));
      else if (r.len !== undefined && len !== r.len) errors.push(msg(t.len(name, r.len, text)));
      else if (r.min !== undefined && len < r.min) errors.push(msg(t.min(name, r.min, text)));
      else if (r.max !== undefined && len > r.max) errors.push(msg(t.max(name, r.max, text)));
      else if (r.pattern && !r.pattern.test(value)) errors.push(msg(t.pattern(name)));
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
