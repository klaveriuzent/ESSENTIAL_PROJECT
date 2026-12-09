import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { bilingual, localImports, parse, parseControl } from '../../src/docs/demoMeta.js';

describe('parse (demo metadata comment)', () => {
  const raw = `/**
 * title: Dasar
 * title.en: Basic
 * control: status = success | error
 * control: reverse = boolean
 */
import { Result } from '@/components';
`;

  it('reads the keys, collects every control line, and strips the comment from the code', () => {
    const { meta, code } = parse(raw);
    assert.equal(meta.title, 'Dasar');
    assert.deepEqual(meta.controls, ['status = success | error', 'reverse = boolean']);
    assert.equal(code, "import { Result } from '@/components';");
  });

  it('bilingual falls back to the language that exists', () => {
    assert.deepEqual(bilingual({ title: 'Dasar', 'title.en': 'Basic' }, 'title'), { id: 'Dasar', en: 'Basic' });
    assert.deepEqual(bilingual({ 'title.en': 'Basic' }, 'title'), { id: 'Basic', en: 'Basic' });
    assert.equal(bilingual({}, 'title'), undefined);
  });
});

describe('parseControl', () => {
  it('options: buttons, first one selected', () => {
    assert.deepEqual(parseControl('status = success | info | error'), {
      name: 'status',
      type: 'options',
      options: ['success', 'info', 'error'],
      initial: 'success',
    });
  });

  it('a starred option is selected at the start', () => {
    const c = parseControl('status = 403 | 404* | 500');
    assert.deepEqual(c.options, ['403', '404', '500']);
    assert.equal(c.initial, '404');
  });

  it('boolean: a switch, off unless "on"', () => {
    assert.deepEqual(parseControl('reverse = boolean'), { name: 'reverse', type: 'boolean', initial: false });
    assert.equal(parseControl('loading = boolean on').initial, true);
  });

  it('ignores lines it cannot read', () => {
    assert.equal(parseControl('just text'), null);
  });
});

describe('localImports', () => {
  it('finds helper files imported from the same or a sibling demo folder', () => {
    const code = `import { Card } from '@/components';
import { PAGES } from './_pages.jsx';
import { orders } from '../table/_data.js';
import Other from './02-other.jsx';`;
    assert.deepEqual(localImports(code, 'adminlayout'), ['adminlayout/_pages.jsx', 'table/_data.js']);
  });
});
