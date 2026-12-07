import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DISPLAY, MARGIN_BOTTOM, PADDING, ROUNDED, cx, unless } from '@klaveriuzent/essential-ui-core/cx.js';

describe('cx', () => {
  it('joins truthy class names', () => {
    assert.equal(cx('a', false, null, undefined, '', 'b'), 'a b');
  });
});

describe('unless', () => {
  it('keeps the default when className does not set the property', () => {
    assert.equal(unless(undefined, 'mb-5', MARGIN_BOTTOM), 'mb-5');
    assert.equal(unless('text-red-500 mt-2', 'mb-5', MARGIN_BOTTOM), 'mb-5');
  });

  it('drops the default when className sets the same property', () => {
    assert.equal(unless('mb-0', 'mb-5', MARGIN_BOTTOM), '');
    assert.equal(unless('my-2', 'mb-5', MARGIN_BOTTOM), '');
    assert.equal(unless('-mb-px', 'mb-5', MARGIN_BOTTOM), '');
    assert.equal(unless('!mb-0', 'mb-5', MARGIN_BOTTOM), '');
    assert.equal(unless('px-0 py-4', 'px-8 py-12', PADDING), '');
    assert.equal(unless('rounded-none', 'rounded-md', ROUNDED), '');
    assert.equal(unless('rounded', 'rounded-md', ROUNDED), '');
  });

  it('classes with a variant do not count', () => {
    assert.equal(unless('md:mb-0 hover:shadow-lg', 'mb-5', MARGIN_BOTTOM), 'mb-5');
  });

  it('display keywords match whole classes only', () => {
    assert.equal(unless('flex', 'inline-flex', DISPLAY), '');
    assert.equal(unless('flex-col items-start', 'inline-flex', DISPLAY), 'inline-flex');
  });
});
