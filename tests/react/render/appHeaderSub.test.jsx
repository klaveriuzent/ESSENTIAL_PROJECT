// AppHeader subHeader: a second row under the main one; without it the header stays a single row.
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import AdminLayout from '@/components/AdminLayout/AdminLayout.tsx';
import AppHeader from '@/components/AppHeader/AppHeader.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);

describe('AppHeader subHeader', () => {
  it('puts the main row and the second row inside the sticky header', () => {
    const { container } = render(
      <AdminLayout header={<AppHeader menuItems={[{ key: 'a', label: 'Reports' }]} subHeader={<nav aria-label="Trail">Home / Reports</nav>} classNames={{ sub: 'bg-page' }} />} />
    );
    const root = part(container, 'app-header');
    const bar = part(container, 'app-header-bar');
    const sub = part(container, 'app-header-sub');
    expect(root.className).toContain('sticky');
    expect([...root.children]).toEqual([bar, sub]);
    expect(bar.contains(part(container, 'app-header-toggle'))).toBe(true);
    expect(bar.className).toContain('h-14');
    expect(sub.className).toContain('bg-page');
    expect(sub.textContent).toBe('Home / Reports');
  });

  it('stays one row without it', () => {
    const { container } = render(<AdminLayout header={<AppHeader subHeader={false} />} />);
    expect(part(container, 'app-header-bar')).toBeNull();
    expect(part(container, 'app-header-sub')).toBeNull();
    expect(part(container, 'app-header').className).toContain('h-[57px]');
  });
});
