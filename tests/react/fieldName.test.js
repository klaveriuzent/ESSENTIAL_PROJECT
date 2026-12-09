import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { nameProps } from '../../packages/react/src/components/Form/context.ts';

describe('field accessible name', () => {
  it('uses the own aria-label first, then aria-labelledby, then the Form.Item label', () => {
    assert.deepEqual(nameProps('Vendor', undefined, 'f-label'), { 'aria-label': 'Vendor', 'aria-labelledby': undefined });
    assert.deepEqual(nameProps(undefined, 'own-label', 'f-label'), { 'aria-label': undefined, 'aria-labelledby': 'own-label' });
    assert.deepEqual(nameProps(undefined, undefined, 'f-label'), { 'aria-label': undefined, 'aria-labelledby': 'f-label' });
    assert.deepEqual(nameProps(undefined, undefined, undefined), { 'aria-label': undefined, 'aria-labelledby': undefined });
  });
});
