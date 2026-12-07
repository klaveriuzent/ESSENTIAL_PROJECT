import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { textOf } from '@klaveriuzent/essential-ui-core/Select/textOf.js';

// Minimal stand-ins for React elements: textOf only reads props.children.
const el = (...children) => ({ props: { children: children.length === 1 ? children[0] : children } });

describe('textOf', () => {
  it('returns strings and numbers as text', () => {
    assert.equal(textOf('Jakarta'), 'Jakarta');
    assert.equal(textOf(42), '42');
  });

  it('reads the text inside elements and arrays', () => {
    assert.equal(textOf(el(el(), ' Jakarta')), ' Jakarta');
    assert.equal(textOf(el('PT ', el('Bravo'), ' Teknik')), 'PT Bravo Teknik');
  });

  it('empty values give an empty string', () => {
    for (const v of [null, undefined, false, true]) assert.equal(textOf(v), '');
  });
});
