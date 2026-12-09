import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addTags, hasSeparator, isEmail, splitTokens } from '@klaveriuzent/essential-ui-core/TagInput/tagInputUtils.js';

describe('tag input helpers', () => {
  it('splits pasted text at the separators and new lines', () => {
    assert.deepEqual(splitTokens('a, b;c\n d ,', [',', ';']), ['a', 'b', 'c', 'd']);
    assert.deepEqual(splitTokens('a.b|c', ['|']), ['a.b', 'c']);
    assert.deepEqual(splitTokens('', [',']), []);
    assert.equal(hasSeparator('a,b', [',']), true);
    assert.equal(hasSeparator('ab', [',']), false);
  });

  it('adds tags, rejecting duplicates, invalid values and overflow', () => {
    const r = addTags(['a@x.co'], ['A@X.co', 'bad', 'b@x.co', 'c@x.co'], { validate: isEmail, maxCount: 2 });
    assert.deepEqual(r.tags, ['a@x.co', 'b@x.co']);
    assert.deepEqual(r.added, ['b@x.co']);
    assert.deepEqual(r.rejected.map((x) => x.reason), ['duplicate', 'invalid', 'max']);
  });

  it('keeps a validation message and can compare case-sensitively', () => {
    const r = addTags([], ['x'], { validate: () => 'Too short' });
    assert.equal(r.rejected[0].message, 'Too short');
    assert.deepEqual(addTags(['A'], ['a'], { caseSensitive: true }).tags, ['A', 'a']);
  });

  it('checks e-mail addresses', () => {
    assert.equal(isEmail('budi@contoh.co.id'), true);
    assert.equal(isEmail('budi@contoh'), false);
    assert.equal(isEmail('budi contoh@x.id'), false);
  });
});
