// Ribbon / Badge.Ribbon: wraps its children, text on the corner, colors and placement, parts.
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import Badge from '@/components/Badge/Badge.tsx';
import Ribbon from '@/components/Badge/Ribbon.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);

describe('Ribbon', () => {
  it('Badge.Ribbon is Ribbon; children first, the ribbon over the corner', () => {
    expect(Badge.Ribbon).toBe(Ribbon);
    const { container } = render(
      <Badge.Ribbon text="Baru" id="promo">
        <div>Kartu</div>
      </Badge.Ribbon>
    );
    const root = part(container, 'ribbon');
    expect(root.id).toBe('promo');
    expect(root.className).toContain('relative');
    expect(root.firstElementChild.textContent).toBe('Kartu');
    const ribbon = part(root, 'ribbon-ribbon');
    expect(ribbon.className).toContain('-right-2');
    expect(ribbon.className).toContain('bg-primary');
    expect(part(root, 'ribbon-text').textContent).toBe('Baru');
    expect(part(root, 'ribbon-corner').getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByText('Baru')).toBeTruthy();
  });

  it('color names, CSS colors, start placement, part classes', () => {
    const { container, rerender } = render(<Ribbon text="Promo" color="volcano" placement="start" classNames={{ text: 'tracking-wide' }} />);
    expect(part(container, 'ribbon-ribbon').className).toContain('bg-red-700');
    expect(part(container, 'ribbon-ribbon').className).toContain('-left-2');
    expect(part(container, 'ribbon-text').className).toContain('tracking-wide');
    rerender(<Ribbon text="Promo" color="#7c3aed" />);
    expect(part(container, 'ribbon-ribbon').style.backgroundColor).toBe('#7c3aed');
    expect(part(container, 'ribbon-corner').style.backgroundColor).toBe('#7c3aed');
  });
});
