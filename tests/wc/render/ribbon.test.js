// <eui-ribbon>: the same parts as the React Ribbon; text from the prop or slot="text".
import { afterEach, describe, expect, it } from 'vitest';
import '@klaveriuzent/essential-ui-wc/ribbon.js';

const settle = async (el) => {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await el.updateComplete;
};
async function mount(html) {
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  document.body.append(wrap);
  const el = wrap.firstElementChild;
  await settle(el);
  return el;
}
const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<eui-ribbon>', () => {
  it('wraps the children; text, color, placement', async () => {
    const el = await mount('<eui-ribbon text="Baru" color="success" placement="start"><p>Kartu</p></eui-ribbon>');
    const root = part(el, 'ribbon');
    expect(root.firstElementChild.querySelector('p').textContent).toBe('Kartu');
    const ribbon = part(el, 'ribbon-ribbon');
    expect(ribbon.className).toContain('bg-success');
    expect(ribbon.className).toContain('-left-2');
    expect(part(el, 'ribbon-text').textContent).toBe('Baru');
    el.text = 'Lama';
    el.color = '#7c3aed';
    await settle(el);
    expect(part(el, 'ribbon-text').textContent).toBe('Lama');
    expect(ribbon.style.backgroundColor).toBe('#7c3aed');
  });

  it('slot="text" content wins; the text prop is plain text', async () => {
    const el = await mount('<eui-ribbon text="<b>x</b>"><b slot="text">v0.6.0</b><div>Isi</div></eui-ribbon>');
    expect(part(el, 'ribbon-text').querySelector('b').textContent).toBe('v0.6.0');
    el.querySelector('[slot="text"]').remove();
    await settle(el);
    expect(part(el, 'ribbon-text').textContent).toBe('<b>x</b>');
    expect(part(el, 'ribbon-text').querySelector('b')).toBeNull();
  });
});
