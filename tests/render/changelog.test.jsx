// The docs Changelog page: drawn from CHANGELOG.md with the kit's components.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Changelog from '@/docs/guides/Changelog.jsx';

const pkg = JSON.parse(readFileSync('package.json', 'utf8')); // tests run from the project folder

describe('docs Changelog page', () => {
  it('shows the latest version, one card per version and links to the GitHub release pages', () => {
    const { container } = render(<Changelog />);
    expect(screen.getAllByText(`v${pkg.version}`).length).toBeGreaterThan(0);
    expect(container.querySelectorAll('[data-slot="card"]').length).toBeGreaterThan(4); // 4 statistic tiles + versions
    const release = container.querySelector(`a[href$="/releases/tag/v${pkg.version}"]`);
    expect(release).not.toBeNull();
    expect(release.getAttribute('rel')).toContain('noopener');
  });

  it('filters by kind of change and searches; nothing found shows the empty state', async () => {
    const user = userEvent.setup();
    const { container } = render(<Changelog />);
    const before = container.querySelectorAll('li').length;
    await user.click(screen.getByRole('radio', { name: 'Security' }));
    const security = container.querySelectorAll('li').length;
    expect(security).toBeGreaterThan(0);
    expect(security).toBeLessThan(before);
    await user.click(screen.getByRole('radio', { name: 'All' }));
    await user.type(screen.getByRole('textbox', { name: 'Search the changelog' }), 'zzzz-no-such-change');
    expect(screen.getByText('No change matches.')).toBeTruthy();
  });
});
