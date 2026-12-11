// SCurve: running totals, summary verdict, today line, keyboard readout, data table.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import SCurve from '@/components/Chart/SCurve.tsx';

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 600, height: 320, top: 0, left: 0, right: 600, bottom: 320, x: 0, y: 0 });
});
afterEach(() => vi.restoreAllMocks());

const data = [
  { period: 'W1', plan: 10, actual: 8 },
  { period: 'W2', plan: 30, actual: 20 },
  { period: 'W3', plan: 40 },
  { period: 'W4', plan: 20 },
];

describe('SCurve', () => {
  it('sums the periods, says how far behind, marks today', () => {
    const { container } = render(<SCurve data={data} aria-label="Progress" />);
    expect(container.textContent).toContain('Behind by 12%');
    const chart = screen.getByRole('group', { name: /^Progress: Actual 28%, Plan 40%, Behind by 12%/ });
    expect(chart).toBeTruthy();
    expect([...container.querySelectorAll('svg text')].map((t) => t.textContent)).toEqual(expect.arrayContaining(['Today', '100%', '0%']));
    // plan and actual lines, actual points only where there is an actual
    expect(container.querySelectorAll('svg circle')).toHaveLength(2);
    const rows = [...container.querySelectorAll('tbody tr')].map((r) => r.textContent);
    expect(rows[1]).toBe('W2402840%28%');
    expect(rows[3]).toBe('W4100100%');
    fireEvent.focus(chart);
    expect(screen.getByRole('presentation').textContent).toContain('W1');
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    expect(screen.getByRole('presentation').textContent).toContain('−12%');
  });

  it('ahead, amounts on the axis, no summary or today line on request', () => {
    const ahead = [{ period: 'A', plan: 10, actual: 30 }, { period: 'B', plan: 90 }];
    const { container, rerender } = render(<SCurve data={ahead} unit="value" today={false} />);
    expect(container.textContent).toContain('Ahead by 20%');
    expect([...container.querySelectorAll('svg text')].map((t) => t.textContent)).not.toContain('Today');
    expect([...container.querySelectorAll('svg text')].map((t) => t.textContent)).toContain('100');
    rerender(<SCurve data={ahead} summary={false} />);
    expect(container.textContent).not.toContain('Ahead by');
  });

  it('shows the empty state without data', () => {
    const { container } = render(<SCurve data={[]} />);
    expect(container.querySelector('svg circle')).toBeNull();
  });
});
