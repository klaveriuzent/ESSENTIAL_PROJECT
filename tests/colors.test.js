import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { textOn } from '@klaveriuzent/essential-ui-core/colors.js';

describe('textOn', () => {
  it('dark text on light hex colors', () => {
    assert.equal(textOn('#ffffff'), '#212529');
    assert.equal(textOn('#fadb14'), '#212529'); // yellow
    assert.equal(textOn('#fff'), '#212529');
  });

  it('white text on dark or saturated hex colors', () => {
    assert.equal(textOn('#1677ff'), '#fff');
    assert.equal(textOn('#000'), '#fff');
    assert.equal(textOn('#52c41a'), '#fff');
  });

  it('white text when the color cannot be measured', () => {
    assert.equal(textOn('rgb(255, 255, 255)'), '#fff');
    assert.equal(textOn('tomato'), '#fff');
    assert.equal(textOn(undefined), '#fff');
  });
});
