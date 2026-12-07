import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { containsKey, findItem, findParentKeys } from '@klaveriuzent/essential-ui-core/AppSidebar/menuUtils.js';

const menu = [
  {
    type: 'group',
    label: 'Main',
    children: [
      { key: 'dashboard', label: 'Dashboard' },
      {
        key: 'transactions',
        label: 'Transactions',
        children: [
          { key: 'pr', label: 'Purchase Request' },
          { key: 'po', label: 'Purchase Order', children: [{ key: 'po-open', label: 'Open' }] },
        ],
      },
    ],
  },
  { type: 'divider' },
  { key: 'reports', label: 'Reports' },
];

describe('menuUtils', () => {
  it('findItem finds items at any depth, through groups', () => {
    assert.equal(findItem(menu, 'po-open').label, 'Open');
    assert.equal(findItem(menu, 'reports').label, 'Reports');
    assert.equal(findItem(menu, 'missing'), null);
  });

  it('findParentKeys returns the submenu keys above an item (groups are not submenus)', () => {
    assert.deepEqual(findParentKeys(menu, 'po-open'), ['transactions', 'po']);
    assert.deepEqual(findParentKeys(menu, 'dashboard'), []);
  });

  it('containsKey tells whether a key is somewhere inside', () => {
    assert.equal(containsKey(findItem(menu, 'transactions').children, 'po-open'), true);
    assert.equal(containsKey(findItem(menu, 'transactions').children, 'reports'), false);
  });
});
