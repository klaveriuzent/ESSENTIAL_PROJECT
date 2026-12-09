import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { tw } from '@klaveriuzent/essential-ui-core/tw.js';
import { themeVars } from '@klaveriuzent/essential-ui-core/theme.js';
import { mergeProps, slots } from '../../packages/react/src/components/ConfigProvider/componentProps.ts';

describe('tw', () => {
  it('a later layer replaces the same property', () => {
    assert.equal(tw('p-2 text-sm text-ink', 'p-4'), 'text-sm text-ink p-4');
    assert.equal(tw('rounded-md shadow-sm', 'rounded-none shadow-none'), 'rounded-none shadow-none');
    assert.equal(tw('bg-surface text-ink', 'bg-primary text-white'), 'bg-primary text-white');
  });

  it('classes inside one layer never drop each other', () => {
    assert.equal(tw('px-3 pl-8 p-1'), 'px-3 pl-8 p-1');
  });

  it('a wider class drops the narrower ones, not the other way round', () => {
    assert.equal(tw('px-4 pt-2 mb-1', 'p-0'), 'mb-1 p-0');
    assert.equal(tw('p-4', 'px-0'), 'p-4 px-0');
    assert.equal(tw('w-8 h-8', 'size-4'), 'size-4');
    assert.equal(tw('rounded-t-md', 'rounded-lg'), 'rounded-lg');
  });

  it('text size, color and alignment are separate', () => {
    assert.equal(tw('text-sm text-ink text-left', 'text-danger'), 'text-sm text-left text-danger');
    assert.equal(tw('text-sm', 'text-[13px]'), 'text-[13px]');
    assert.equal(tw('text-ink', 'text-[#123456]'), 'text-[#123456]');
  });

  it('border width, style and color are separate', () => {
    assert.equal(tw('border border-line border-solid', 'border-primary'), 'border border-solid border-primary');
    assert.equal(tw('border border-line', 'border-0'), 'border-line border-0');
    assert.equal(tw('border-dashed', 'border-solid'), 'border-solid');
  });

  it('shadow size and color, ring width and color are separate', () => {
    assert.equal(tw('shadow-xs shadow-black/5', 'shadow-lg'), 'shadow-black/5 shadow-lg');
    assert.equal(tw('ring-2 ring-primary/30', 'ring-danger'), 'ring-2 ring-danger');
  });

  it('variants only replace the same variant', () => {
    assert.equal(tw('p-2 md:p-4 hover:bg-page', 'md:p-0'), 'p-2 hover:bg-page md:p-0');
    assert.equal(tw('hover:bg-page dark:hover:bg-white/5', 'hover:bg-primary'), 'dark:hover:bg-white/5 hover:bg-primary');
    assert.equal(tw('[&_svg]:size-4', '[&_svg]:size-5'), '[&_svg]:size-5');
  });

  it('important and negative values count as the same property', () => {
    assert.equal(tw('mt-2', '-mt-1'), '-mt-1');
    assert.equal(tw('mb-5', '!mb-0'), '!mb-0');
    assert.equal(tw('mb-5', 'mb-0!'), 'mb-0!');
  });

  it('display, position, flex direction', () => {
    assert.equal(tw('inline-flex relative flex-row', 'flex absolute flex-col'), 'flex absolute flex-col');
    assert.equal(tw('flex flex-1', 'hidden'), 'flex-1 hidden');
  });

  it('text transform, font style, decoration', () => {
    assert.equal(tw('uppercase italic underline text-xs', 'normal-case not-italic no-underline'), 'text-xs normal-case not-italic no-underline');
  });

  it('space between children', () => {
    assert.equal(tw('space-y-3 space-x-2', 'space-y-1'), 'space-x-2 space-y-1');
  });

  it('unknown classes and duplicates', () => {
    assert.equal(tw('my-widget truncate', 'my-widget other'), 'truncate my-widget other');
    assert.equal(tw(undefined, false, 'a', null), 'a');
    assert.equal(tw(), '');
  });
});

describe('mergeProps', () => {
  it('props win, undefined props keep the preset, classes and styles merge', () => {
    const preset = { size: 'small', bordered: false, className: 'p-2 shadow', style: { color: 'red' }, classNames: { header: 'bg-page', body: 'p-2' }, styles: { header: { margin: 1 } } };
    const out = mergeProps(preset, { size: undefined, bordered: true, className: 'p-4', style: { width: 1 }, classNames: { body: 'p-0' }, styles: { header: { padding: 2 } } });
    assert.equal(out.size, 'small');
    assert.equal(out.bordered, true);
    assert.equal(out.className, 'shadow p-4');
    assert.deepEqual(out.style, { color: 'red', width: 1 });
    assert.deepEqual(out.classNames, { header: 'bg-page', body: 'p-0' });
    assert.deepEqual(out.styles, { header: { margin: 1, padding: 2 } });
  });

  it('no preset: the props object itself', () => {
    const props = { a: 1 };
    assert.equal(mergeProps(undefined, props), props);
  });
});

describe('slots', () => {
  it('marks parts and merges classes / styles', () => {
    const slot = slots('card', { className: 'm-2 rounded-none', style: { width: 10 }, classNames: { root: 'shadow-lg', header: 'px-0' }, styles: { header: { color: 'red' } } });
    assert.deepEqual(slot('root', 'rounded-md shadow-sm', { height: 1 }), {
      'data-slot': 'card',
      className: 'shadow-lg m-2 rounded-none',
      style: { height: 1, width: 10 },
    });
    assert.deepEqual(slot('header', 'px-4 py-2'), { 'data-slot': 'card-header', className: 'py-2 px-0', style: { color: 'red' } });
    assert.deepEqual(slot('body', 'p-4'), { 'data-slot': 'card-body', className: 'p-4' });
    assert.equal(slot.sty('body', undefined), undefined);
  });
});

describe('themeVars shape tokens', () => {
  it('borderRadius scales every radius, explicit radii win', () => {
    const v = themeVars({ borderRadius: 8, radiusLg: '1rem' });
    assert.equal(v['--radius-md'], '8px');
    assert.equal(v['--radius-sm'], 'calc(8px * 0.6667)');
    assert.equal(v['--radius-lg'], '1rem');
    assert.equal(v['--radius'], v['--radius-sm']);
  });

  it('spacing sets the Tailwind step', () => {
    assert.deepEqual(themeVars({ spacing: '0.2rem' }), { '--spacing': '0.2rem' });
  });
});

describe('themeVars badge tokens', () => {
  it('badgeSize / badgeFontSize set the badge variables (numbers are pixels)', () => {
    assert.deepEqual(themeVars({ badgeSize: 20, badgeFontSize: '12px' }), { '--badge-size': '20px', '--badge-font-size': '12px' });
  });
});
