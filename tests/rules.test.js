import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isEmpty, runRules } from '@klaveriuzent/essential-ui-core/Form/rules.js';

describe('isEmpty', () => {
  it('treats undefined, null, empty string and empty array as empty', () => {
    for (const v of [undefined, null, '', []]) assert.equal(isEmpty(v), true);
  });
  it('keeps 0, false and spaces as filled', () => {
    for (const v of [0, false, ' ', ['a']]) assert.equal(isEmpty(v), false);
  });
});

describe('runRules', () => {
  it('required uses the label in the message', async () => {
    assert.deepEqual(await runRules([{ required: true }], '', 'Vendor', {}), ['Vendor is required']);
  });

  it('falls back to "This field" when the label is not text', async () => {
    assert.deepEqual(await runRules([{ required: true }], undefined, undefined, {}), ['This field is required']);
  });

  it('required + whitespace rejects blank text', async () => {
    assert.equal((await runRules([{ required: true, whitespace: true }], '   ', 'Name', {})).length, 1);
    assert.equal((await runRules([{ required: true }], '   ', 'Name', {})).length, 0);
  });

  it('custom message wins', async () => {
    assert.deepEqual(await runRules([{ required: true, message: 'Pick a vendor' }], null, 'Vendor', {}), ['Pick a vendor']);
  });

  it('type checks skip empty values (only required catches those)', async () => {
    assert.deepEqual(await runRules([{ type: 'email' }], '', 'Email', {}), []);
  });

  it('email / url / number types', async () => {
    assert.deepEqual(await runRules([{ type: 'email' }], 'budi@', 'Email', {}), ['Email is not a valid email']);
    assert.deepEqual(await runRules([{ type: 'email' }], 'budi@contoh.test', 'Email', {}), []);
    assert.deepEqual(await runRules([{ type: 'url' }], 'ftp://x', 'Site', {}), ['Site is not a valid URL']);
    assert.deepEqual(await runRules([{ type: 'number' }], '12', 'Qty', {}), ['Qty must be a number']);
  });

  it('min / max / len count characters for text and the value for numbers', async () => {
    assert.deepEqual(await runRules([{ min: 3 }], 'ab', 'Code', {}), ['Code must be at least 3 characters']);
    assert.deepEqual(await runRules([{ max: 2 }], 'abc', 'Code', {}), ['Code cannot be longer than 2 characters']);
    assert.deepEqual(await runRules([{ len: 4 }], 'abc', 'PIN', {}), ['PIN must be exactly 4 characters']);
    assert.deepEqual(await runRules([{ min: 1 }], 0, 'Qty', {}), ['Qty must be at least 1']);
  });

  it('pattern', async () => {
    assert.equal((await runRules([{ pattern: /^PO-\d+$/ }], 'PR-1', 'No', {})).length, 1);
    assert.equal((await runRules([{ pattern: /^PO-\d+$/ }], 'PO-12', 'No', {})).length, 0);
  });

  it('validator runs even for empty values and reports the thrown message', async () => {
    const rule = {
      validator: async (_, v) => {
        if (!v) throw new Error('Needed for capex');
      },
    };
    assert.deepEqual(await runRules([rule], '', 'Budget', {}), ['Needed for capex']);
  });

  it('rule functions can read other fields (confirm password)', async () => {
    const confirm = ({ getFieldValue }) => ({
      validator: (_, v) => (v === getFieldValue('password') ? Promise.resolve() : Promise.reject(new Error('Passwords differ'))),
    });
    assert.deepEqual(await runRules([confirm], 'abc', 'Confirm', { password: 'abd' }), ['Passwords differ']);
    assert.deepEqual(await runRules([confirm], 'abc', 'Confirm', { password: 'abc' }), []);
  });

  it('collects one error per failing rule', async () => {
    const errors = await runRules([{ min: 5 }, { pattern: /^\d+$/ }], 'ab', 'Code', {});
    assert.equal(errors.length, 2);
  });
});
