// Radar: shapes per series, grid rings, labels, legend toggling, arrow keys and tooltip, data table.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import Radar from '@/components/Chart/Radar.tsx';

const data = [
  { v: 'A', c: 'Price', s: 8 },
  { v: 'A', c: 'Quality', s: 6 },
  { v: 'A', c: 'Delivery', s: 9 },
  { v: 'B', c: 'Price', s: 5 },
  { v: 'B', c: 'Quality', s: 9 },
  { v: 'B', c: 'Delivery', s: null },
];

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 500, height: 360, top: 0, left: 0, right: 500, bottom: 360, x: 0, y: 0 });
});
afterEach(() => vi.restoreAllMocks());

const shapes = (container) => [...container.querySelectorAll('svg g[data-series] > path')];

describe('Radar', () => {
  it('one shape per series, rings, spokes and labels; a table for screen readers', () => {
    const { container } = render(<Radar data={data} xField="c" yField="s" colorField="v" yAxis={{ max: 10 }} aria-label="Vendor scores" />);
    expect(screen.getByRole('group', { name: 'Vendor scores' }).getAttribute('aria-roledescription')).toBe('chart');
    expect(shapes(container)).toHaveLength(2);
    expect(shapes(container)[0].getAttribute('d')).toMatch(/^M.*L.*Z$/);
    expect(shapes(container)[0].getAttribute('fill-opacity')).toBe('0.25');
    const labels = [...container.querySelectorAll('svg text')].map((t) => t.textContent);
    expect(labels).toEqual(expect.arrayContaining(['Price', 'Quality', 'Delivery', '10']));
    expect(container.querySelectorAll('svg line')).toHaveLength(3);
    const table = container.querySelector('table');
    expect(table.querySelector('caption').textContent).toBe('Vendor scores');
    expect([...table.querySelectorAll('tbody tr')].map((r) => r.textContent)).toEqual(['Price85', 'Quality69', 'Delivery9']);
  });

  it('smooth curves, circle rings, no fill, points', () => {
    const { container } = render(<Radar data={data} xField="c" yField="s" colorField="v" smooth gridShape="circle" area={false} point />);
    expect(shapes(container)[0].getAttribute('d')).toContain('C');
    expect(shapes(container)[0].style.fill).toBe('none');
    expect([...container.querySelectorAll('svg g[aria-hidden] path')].every((p) => p.getAttribute('d').includes('A'))).toBe(true);
    expect(container.querySelectorAll('svg g[data-series] > circle')).toHaveLength(5);
  });

  it('legend hides a series; arrow keys show a spoke in the tooltip', async () => {
    const { container } = render(<Radar data={data} xField="c" yField="s" colorField="v" />);
    fireEvent.click(screen.getByRole('button', { name: 'B' }));
    expect(screen.getByRole('button', { name: 'B' }).getAttribute('aria-pressed')).toBe('false');
    expect(shapes(container)).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'B' }));
    const chart = screen.getByRole('group');
    await act(async () => chart.focus());
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    const tip = container.querySelector('[data-slot="chart-tooltip"]');
    expect(tip.textContent).toContain('Quality');
    expect(tip.textContent).toContain('6');
    expect(tip.textContent).toContain('9');
    fireEvent.keyDown(chart, { key: 'Escape' });
    expect(container.querySelector('[data-slot="chart-tooltip"]')).toBeNull();
  });

  it('one series: no legend; empty data: the empty state', () => {
    const { container, rerender } = render(<Radar data={data.filter((d) => d.v === 'A')} xField="c" yField="s" />);
    expect(container.querySelector('[data-slot="chart-legend"]')).toBeNull();
    rerender(<Radar data={[]} xField="c" yField="s" />);
    expect(shapes(container)).toHaveLength(0);
  });
});
