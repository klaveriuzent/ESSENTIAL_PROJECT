import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { RIBBON_COLORS, ribbonLook } from '@klaveriuzent/essential-ui-core/recipes/ribbon.js';

describe('ribbonLook', () => {
  it('theme and preset names are classes on the ribbon and its corner', () => {
    const look = ribbonLook({ color: 'success' });
    assert.match(look.ribbon, /bg-success/);
    assert.match(look.corner, /bg-success/);
    assert.equal(look.style, undefined);
    assert.match(ribbonLook({ color: 'purple' }).ribbon, /bg-purple-600/);
    for (const classes of Object.values(RIBBON_COLORS)) assert.match(classes, /^bg-\S+ text-(white|ink)$/);
  });

  it('placement: end sticks out on the right, start on the left; the fold follows', () => {
    const end = ribbonLook();
    assert.match(end.ribbon, /-right-2/);
    assert.match(end.corner, /right-0/);
    const start = ribbonLook({ placement: 'start' });
    assert.match(start.ribbon, /-left-2/);
    assert.match(start.corner, /left-0/);
    assert.match(end.ribbon, /bg-primary/);
  });

  it('plain CSS colors go inline with a readable text color; anything else falls back to primary', () => {
    assert.deepEqual(ribbonLook({ color: '#fadb14' }).style, { backgroundColor: '#fadb14', color: '#212529' });
    assert.deepEqual(ribbonLook({ color: 'rgb(124 58 237)' }).cornerStyle, { backgroundColor: 'rgb(124 58 237)' });
    assert.deepEqual(ribbonLook({ color: 'teal' }).style, { backgroundColor: 'teal', color: '#fff' });
    for (const bad of ['url(x.png)', 'red; background:url(x)', 'expression(alert(1))', '']) {
      const look = ribbonLook({ color: bad });
      assert.equal(look.style, undefined, bad);
      assert.match(look.ribbon, /bg-primary/, bad);
    }
  });
});
