// Customization contract: className / style / classNames / styles, data-slot on every part, and
// ConfigProvider `components` presets. One describe block per component.
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Card from '@/components/Card/Card.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);

describe('Card', () => {
  it('marks its parts and takes classNames / styles per part', () => {
    const { container } = render(
      <Card
        title="Summary"
        extra="More"
        actions={['A', 'B']}
        id="c1"
        className="rounded-none"
        style={{ width: 300 }}
        classNames={{ header: 'bg-page px-0', body: 'p-0', action: 'text-danger' }}
        styles={{ title: { color: 'red' } }}
      >
        Body
      </Card>
    );
    const root = part(container, 'card');
    expect(root.id).toBe('c1');
    expect(root.style.width).toBe('300px');
    expect(root.className).toContain('rounded-none');
    expect(root.className).not.toContain('rounded-md');
    const header = part(container, 'card-header');
    expect(header.className).toContain('bg-page');
    expect(header.className).not.toMatch(/\bpx-4\b/);
    expect(part(container, 'card-title').style.color).toBe('red');
    expect(part(container, 'card-body').className).not.toMatch(/\bp-4\b/);
    expect(container.querySelectorAll('[data-slot="card-action"]')[1].className).toContain('text-danger');
  });

  it('takes defaults from ConfigProvider components; own props still win', () => {
    const { container } = render(
      <ConfigProvider components={{ Card: { size: 'small', className: 'shadow-none', classNames: { header: 'bg-page' } } }}>
        <Card title="A">x</Card>
        <Card title="B" size="default" classNames={{ header: 'bg-surface' }}>
          y
        </Card>
      </ConfigProvider>
    );
    const [a, b] = container.querySelectorAll('[data-slot="card"]');
    expect(a.className).toContain('shadow-none');
    expect(part(a, 'card-header').className).toContain('min-h-10'); // small
    expect(part(a, 'card-header').className).toContain('bg-page');
    expect(part(b, 'card-header').className).toContain('min-h-14'); // own size wins
    expect(part(b, 'card-header').className).toContain('bg-surface');
    expect(part(b, 'card-header').className).not.toContain('bg-page');
  });

  it('nested providers merge per component', () => {
    const { container } = render(
      <ConfigProvider components={{ Card: { size: 'small', classNames: { body: 'p-1' } } }}>
        <ConfigProvider components={{ Card: { classNames: { body: 'text-sm' } } }}>
          <Card title="A">x</Card>
        </ConfigProvider>
      </ConfigProvider>
    );
    const body = part(container, 'card-body');
    expect(body.className).toContain('p-1');
    expect(body.className).toContain('text-sm');
    expect(part(container, 'card-header').className).toContain('min-h-10');
  });
});
