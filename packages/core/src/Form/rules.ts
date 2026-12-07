/*
 * Validation rules of Form.Item: required, type (email / url / number), len, min,
 * max, pattern, whitespace, validator, and rule functions ({ getFieldValue }) => rule.
 */

export const isEmpty = (v: unknown): boolean => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_RE = /^https?:\/\/\S+$/i;

/** Validation message texts (see RULE_MESSAGES). `text` is true for a text length, false for a number. */
export interface RuleMessages {
  field: string;
  required: (name: string) => string;
  email: (name: string) => string;
  url: (name: string) => string;
  number: (name: string) => string;
  len: (name: string, n: number, text: boolean) => string;
  min: (name: string, n: number, text: boolean) => string;
  max: (name: string, n: number, text: boolean) => string;
  pattern: (name: string) => string;
  optional: string;
}

/** One validation rule of Form.Item. */
export interface FormRule {
  required?: boolean;
  type?: 'email' | 'url' | 'number' | (string & {});
  len?: number;
  min?: number;
  max?: number;
  pattern?: RegExp;
  whitespace?: boolean;
  message?: string;
  /** Rejects (throws) to fail; the error message is shown unless the rule has a message. */
  validator?: (rule: FormRule, value: unknown) => unknown;
}

/** A rule, or a function of the form that returns one ({ getFieldValue }) => rule. */
export type FormRuleItem = FormRule | ((form: { getFieldValue: (name: string) => unknown }) => FormRule);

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
} satisfies RuleMessages;

/** Runs the rules of one field; resolves to a list of error messages. */
export async function runRules(
  rules: FormRuleItem[] = [],
  value: unknown,
  label: unknown,
  allValues: Record<string, unknown>,
  messages: Partial<RuleMessages> = RULE_MESSAGES,
): Promise<string[]> {
  const t: RuleMessages = { ...RULE_MESSAGES, ...messages };
  const name = typeof label === 'string' ? label : t.field;
  const errors: string[] = [];
  for (const rule of rules) {
    const r = typeof rule === 'function' ? rule({ getFieldValue: (n) => allValues[n] }) : rule;
    const msg = (fallback: string): string => r.message ?? fallback;
    if (r.required && (isEmpty(value) || (r.whitespace && typeof value === 'string' && !value.trim()))) {
      errors.push(msg(t.required(name)));
      continue;
    }
    // Type / length / pattern checks only apply to filled values; a validator always runs 
    if (!isEmpty(value)) {
      const len = typeof value === 'number' ? value : (value as { length: number }).length;
      const text = typeof value !== 'number';
      if (r.type === 'email' && !EMAIL.test(value as string)) errors.push(msg(t.email(name)));
      else if (r.type === 'url' && !URL_RE.test(value as string)) errors.push(msg(t.url(name)));
      else if (r.type === 'number' && typeof value !== 'number') errors.push(msg(t.number(name)));
      else if (r.len !== undefined && len !== r.len) errors.push(msg(t.len(name, r.len, text)));
      else if (r.min !== undefined && len < r.min) errors.push(msg(t.min(name, r.min, text)));
      else if (r.max !== undefined && len > r.max) errors.push(msg(t.max(name, r.max, text)));
      else if (r.pattern && !r.pattern.test(value as string)) errors.push(msg(t.pattern(name)));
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
