// Customization contract for the data display components: className / style / classNames / styles,
// data-slot on every part, ConfigProvider `components` presets, and the small props added with them.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Avatar from '@/components/Avatar/Avatar.tsx';
import Badge from '@/components/Badge/Badge.tsx';
import Descriptions from '@/components/Descriptions/Descriptions.tsx';
import Statistic from '@/components/Statistic/Statistic.tsx';
import Timeline from '@/components/Timeline/Timeline.tsx';
import Tree from '@/components/Tree/Tree.tsx';
import Empty from '@/components/Empty/Empty.tsx';
import Image from '@/components/Image/Image.tsx';
import Carousel from '@/components/Carousel/Carousel.tsx';
import Barcode from '@/components/Barcode/Barcode.tsx';
import QRCode from '@/components/QRCode/QRCode.tsx';
import Watermark from '@/components/Watermark/Watermark.tsx';
import Line from '@/components/Chart/Line.tsx';
import Area from '@/components/Chart/Area.tsx';
import Pie from '@/components/Chart/Pie.tsx';
import Gantt from '@/components/Chart/Gantt.tsx';
import Tiny from '@/components/Chart/Tiny.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const parts = (root, name) => root.querySelectorAll(`[data-slot="${name}"]`);

describe('Avatar', () => {
  it('marks root / text / image and takes classNames, styles and rest', () => {
    const { container } = render(
      <>
        <Avatar id="a1" className="rounded-none" classNames={{ text: 'tracking-wide' }} styles={{ root: { width: 50 } }}>
          AD
        </Avatar>
        <Avatar src="x.png" classNames={{ image: 'object-contain' }} />
      </>
    );
    const [a, b] = parts(container, 'avatar');
    expect(a.id).toBe('a1');
    expect(a.className).toContain('rounded-none');
    expect(a.className).not.toContain('rounded-full');
    expect(a.style.width).toBe('50px');
    expect(part(a, 'avatar-text').className).toContain('tracking-wide');
    expect(part(a, 'avatar-text').textContent).toBe('AD');
    expect(part(b, 'avatar-image').className).toContain('object-contain');
    expect(part(b, 'avatar-image').className).not.toContain('object-cover');
  });

  it('color takes a theme color or any CSS color', () => {
    const { container } = render(
      <>
        <Avatar color="success">A</Avatar>
        <Avatar color="#7c3aed">B</Avatar>
      </>
    );
    const [a, b] = parts(container, 'avatar');
    expect(a.className).toContain('bg-success');
    expect(a.className).not.toMatch(/\bbg-secondary\b/);
    expect(b.style.background).toMatch(/#7c3aed|124, 58, 237/);
  });

  it('Group parts, max.render and presets', () => {
    const { container } = render(
      <ConfigProvider components={{ Avatar: { color: 'success' }, 'Avatar.Group': { classNames: { item: 'ring-0' } } }}>
        <Avatar.Group max={{ count: 2, popover: false, render: (n) => `${n} more` }} classNames={{ more: 'bg-danger' }} data-testid="g">
          <Avatar>A</Avatar>
          <Avatar>B</Avatar>
          <Avatar>C</Avatar>
          <Avatar shape="circle">D</Avatar>
        </Avatar.Group>
      </ConfigProvider>
    );
    const group = part(container, 'avatar-group');
    expect(group.dataset.testid).toBe('g');
    expect(parts(container, 'avatar-group-item')).toHaveLength(3);
    expect(part(container, 'avatar-group-item').className).toContain('ring-0');
    const more = part(container, 'avatar-group-more');
    expect(more.textContent).toBe('2 more');
    expect(more.className).toContain('bg-danger');
    expect(parts(container, 'avatar')[0].className).toContain('bg-success'); // Avatar preset
  });
});

describe('Badge', () => {
  it('marks root / count / indicator and takes classNames / styles', () => {
    const { container } = render(
      <Badge count={120} id="b1" className="ml-2" classNames={{ count: 'px-3', indicator: 'top-1' }} styles={{ count: { fontSize: 13 } }}>
        <span>Inbox</span>
      </Badge>
    );
    const root = part(container, 'badge');
    expect(root.id).toBe('b1');
    expect(root.className).toContain('ml-2');
    const count = part(container, 'badge-count');
    expect(count.textContent).toBe('99+');
    expect(count.className).toContain('px-3');
    expect(count.className).not.toContain('px-1.5');
    expect(count.style.fontSize).toBe('13px');
    expect(part(container, 'badge-indicator').className).toContain('top-1');
  });

  it('dot part, CSS colors and presets with own props winning', () => {
    const { container } = render(
      <ConfigProvider components={{ Badge: { color: 'success', showZero: true } }}>
        <Badge dot classNames={{ dot: 'size-3' }} />
        <Badge count={0} />
        <Badge count={3} color="#ffcc00" />
      </ConfigProvider>
    );
    const dot = part(container, 'badge-dot');
    expect(dot.className).toContain('size-3');
    expect(dot.className).toContain('bg-success');
    const counts = parts(container, 'badge-count');
    expect(counts[0].textContent).toBe('0'); // showZero from the preset
    expect(counts[1].style.background).toMatch(/#ffcc00|255, 204, 0/);
  });
});

describe('Descriptions', () => {
  const items = [
    { label: 'PO', children: 'PO-0012', className: 'text-danger', classNames: { label: 'font-bold' } },
    { label: 'Vendor', children: 'PT Alfa Jaya', styles: { content: { color: 'red' } } },
  ];

  it('plain layout: parts, classNames / styles, per-item classes, rest', () => {
    const { container } = render(
      <Descriptions
        title="Order"
        extra="Edit"
        items={items}
        column={2}
        data-testid="d"
        classNames={{ header: 'mb-2', title: 'text-lg', label: 'text-sm', item: 'pb-1' }}
        styles={{ extra: { color: 'blue' } }}
      />
    );
    const root = part(container, 'descriptions');
    expect(root.dataset.testid).toBe('d');
    expect(part(container, 'descriptions-header').className).toContain('mb-2');
    expect(part(container, 'descriptions-header').className).not.toContain('mb-4');
    expect(part(container, 'descriptions-title').className).toContain('text-lg');
    expect(part(container, 'descriptions-extra').style.color).toBe('blue');
    expect(part(container, 'descriptions-view')).toBeTruthy();
    const [first, second] = parts(container, 'descriptions-item');
    expect(first.className).toContain('pb-1');
    expect(first.className).toContain('text-danger');
    const labels = parts(container, 'descriptions-label');
    expect(labels[0].className).toContain('font-bold');
    expect(labels[0].className).toContain('text-sm');
    expect(labels[0].className).not.toContain('text-xs');
    expect(part(second, 'descriptions-content').style.color).toBe('red');
  });

  it('bordered rows, labelWidth and presets', () => {
    const { container } = render(
      <ConfigProvider components={{ Descriptions: { bordered: true, classNames: { row: 'bg-page' } } }}>
        <Descriptions items={items} column={1} labelWidth={160} />
      </ConfigProvider>
    );
    const rows = parts(container, 'descriptions-row');
    expect(rows).toHaveLength(2);
    expect(rows[0].className).toContain('bg-page');
    const label = part(container, 'descriptions-label');
    expect(label.tagName).toBe('TH');
    expect(label.style.width).toBe('160px');
    expect(label.className).not.toContain('w-px');
    expect(part(container, 'descriptions-content').className).toContain('text-danger'); // item className on the value cell
  });
});

describe('Statistic', () => {
  it('marks title / value / prefix / suffix / trend', () => {
    const { container } = render(
      <Statistic
        title="Spend"
        value={1250}
        prefix="Rp"
        suffix="jt"
        trend={{ value: 5 }}
        id="s1"
        className="p-2"
        classNames={{ value: 'text-3xl', prefix: 'mr-2', trend: 'mt-2' }}
        styles={{ title: { color: 'green' }, suffix: { opacity: 0.5 } }}
      />
    );
    const root = part(container, 'statistic');
    expect(root.id).toBe('s1');
    expect(root.className).toBe('p-2');
    expect(part(container, 'statistic-title').style.color).toBe('green');
    expect(part(container, 'statistic-value').className).toContain('text-3xl');
    expect(part(container, 'statistic-value').className).not.toContain('text-2xl');
    expect(part(container, 'statistic-prefix').className).not.toContain('mr-1');
    expect(part(container, 'statistic-suffix').style.opacity).toBe('0.5');
    expect(part(container, 'statistic-trend').className).toContain('mt-2');
  });

  it('tile parts, valueStyle and presets; formatter still works', () => {
    const { container } = render(
      <ConfigProvider components={{ Statistic: { variant: 'tile', classNames: { icon: 'rounded-full' } } }}>
        <Statistic title="Open" value={7} icon={<span>i</span>} valueStyle={{ color: 'red' }} formatter={(v) => `#${v}`} />
        <Statistic title="Plain" value={1} variant="default" />
      </ConfigProvider>
    );
    const [tile, plain] = parts(container, 'statistic');
    expect(part(tile, 'statistic-icon').className).toContain('rounded-full');
    expect(part(tile, 'statistic-icon').className).not.toContain('rounded-lg');
    expect(part(tile, 'statistic-body')).toBeTruthy();
    expect(part(tile, 'statistic-value').style.color).toBe('red');
    expect(part(tile, 'statistic-value').textContent).toBe('#7');
    expect(part(plain, 'statistic-icon')).toBeNull();
  });
});

describe('Timeline', () => {
  it('marks item / dot / tail / label / content, with per-item className and style', () => {
    const { container } = render(
      <Timeline
        id="t1"
        items={[
          { content: 'Created', label: '09:00', className: 'opacity-80', style: { color: 'red' } },
          { content: 'Approved', color: '#ff00aa', dot: <b>!</b> },
        ]}
        classNames={{ item: 'pb-8', content: 'font-medium', tail: 'bg-primary' }}
        styles={{ dot: { opacity: 0.7 }, label: { color: 'blue' } }}
      />
    );
    expect(part(container, 'timeline').id).toBe('t1');
    const items = parts(container, 'timeline-item');
    expect(items).toHaveLength(2);
    expect(items[0].className).toContain('pb-8');
    expect(items[0].className).not.toContain('pb-3');
    expect(items[0].className).toContain('opacity-80');
    expect(items[0].style.color).toBe('red');
    expect(parts(container, 'timeline-dot')).toHaveLength(2);
    expect(part(container, 'timeline-dot').style.opacity).toBe('0.7');
    expect(part(items[1], 'timeline-dot').textContent).toBe('!');
    expect(part(items[1], 'timeline-dot').style.color).toBe('#ff00aa');
    expect(parts(container, 'timeline-tail')).toHaveLength(1);
    expect(part(container, 'timeline-tail').className).toContain('bg-primary');
    expect(part(container, 'timeline-label').style.color).toBe('blue');
    expect(part(container, 'timeline-content').className).toContain('font-medium');
  });

  it('presets apply, own props win (horizontal too)', () => {
    const { container } = render(
      <ConfigProvider components={{ Timeline: { variant: 'steps', classNames: { content: 'text-sm' } } }}>
        <Timeline orientation="horizontal" items={[{ content: 'A' }, { content: 'B' }]} classNames={{ content: 'text-xs' }} />
      </ConfigProvider>
    );
    const content = part(container, 'timeline-content');
    expect(content.className).toContain('text-xs');
    expect(content.className).not.toContain('text-sm');
    expect(part(container, 'timeline-dot').textContent).toBe('1'); // steps look from the preset
    expect(part(container, 'timeline-tail')).toBeTruthy();
  });
});

describe('Tree', () => {
  const data = [{ key: 'a', title: 'Office', children: [{ key: 'a1', title: 'Chairs' }] }];

  it('marks node / switcher / checkbox / icon / title and takes classNames / styles', () => {
    const { container } = render(
      <Tree
        treeData={data}
        defaultExpandAll
        checkable
        icon={<i>f</i>}
        data-testid="tr"
        className="rounded-none"
        classNames={{ node: 'min-h-10', title: 'font-semibold', checkbox: 'rounded-full' }}
        styles={{ switcher: { color: 'red' }, icon: { opacity: 0.5 } }}
      />
    );
    const root = part(container, 'tree');
    expect(root.dataset.testid).toBe('tr');
    expect(root.className).toContain('rounded-none');
    expect(root.className).not.toContain('rounded-md');
    const nodes = parts(container, 'tree-node');
    expect(nodes).toHaveLength(2);
    expect(nodes[0].className).toContain('min-h-10');
    expect(nodes[0].className).not.toContain('min-h-8');
    expect(part(container, 'tree-switcher').style.color).toBe('red');
    expect(part(container, 'tree-checkbox').className).toContain('rounded-full');
    expect(part(container, 'tree-icon').style.opacity).toBe('0.5');
    expect(part(container, 'tree-title').className).toContain('font-semibold');
  });

  it('switcherIcon as node or function, titleRender, presets and the empty part', () => {
    const { container, rerender } = render(
      <ConfigProvider components={{ Tree: { switcherIcon: <span className="custom-arrow">+</span>, classNames: { empty: 'py-8' } } }}>
        <Tree treeData={data} titleRender={(n) => `# ${n.title}`} />
        <Tree treeData={[]} />
      </ConfigProvider>
    );
    expect(container.querySelector('.custom-arrow')).toBeTruthy();
    expect(part(container, 'tree-title').textContent).toBe('# Office');
    expect(part(container, 'tree-empty').className).toContain('py-8');
    rerender(<Tree treeData={data} defaultExpandAll switcherIcon={({ expanded }) => <em>{expanded ? 'open' : 'shut'}</em>} />);
    expect(part(container, 'tree-switcher').textContent).toBe('open');
  });
});

describe('Empty', () => {
  it('marks image / description / footer; image takes a preset name', () => {
    const { container } = render(
      <Empty image="simple" id="e1" className="my-0" classNames={{ description: 'text-base', footer: 'mt-2' }} styles={{ image: { height: 30 } }}>
        <button type="button">Add</button>
      </Empty>
    );
    const root = part(container, 'empty');
    expect(root.id).toBe('e1');
    expect(root.className).toContain('my-0');
    expect(root.className).not.toContain('my-2');
    expect(part(container, 'empty-image').style.height).toBe('30px');
    expect(part(container, 'empty-image').className).toContain('mb-2'); // simple look
    expect(part(container, 'empty-description').className).toContain('text-base');
    expect(part(container, 'empty-footer').className).toContain('mt-2');
    expect(part(container, 'empty-footer').className).not.toContain('mt-4');
  });

  it('presets apply, own props win', () => {
    const { container } = render(
      <ConfigProvider components={{ Empty: { description: 'Nothing here', image: 'simple' } }}>
        <Empty />
        <Empty description="Own text" image="default" />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'empty-description');
    expect(a.textContent).toBe('Nothing here');
    expect(b.textContent).toBe('Own text');
    expect(parts(container, 'empty-image')[1].className).toContain('mb-3');
  });
});

describe('Image', () => {
  it('root / img / placeholder parts; className stays on the img', () => {
    const { container } = render(
      <Image
        src="a.png"
        alt="Chair"
        width={100}
        className="object-contain"
        rootClassName="rounded-lg"
        loading="lazy"
        classNames={{ placeholder: 'bg-page', error: 'bg-page', root: 'shadow' }}
        styles={{ img: { opacity: 0.9 } }}
      />
    );
    const root = part(container, 'image');
    expect(root.className).toContain('rounded-lg');
    expect(root.className).toContain('shadow');
    expect(root.style.width).toBe('100px');
    const img = part(container, 'image-img');
    expect(img.className).toContain('object-contain');
    expect(img.className).not.toContain('object-cover');
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(img.style.opacity).toBe('0.9');
    // still loading, or failed (the test DOM never decodes images): either part takes its classNames
    expect(container.querySelector('[data-slot="image-placeholder"], [data-slot="image-error"]').className).toContain('bg-page');
  });

  it('mask part with preview.mask, preview / toolbar parts, presets', () => {
    const { container, getByRole } = render(
      <ConfigProvider components={{ Image: { classNames: { mask: 'bg-black/20', toolbar: 'gap-2' } } }}>
        <Image src="a.png" alt="Chair" preview={{ mask: <span>Zoom</span> }} classNames={{ preview: 'z-[2000]' }} />
      </ConfigProvider>
    );
    fireEvent.load(part(container, 'image-img'));
    const mask = part(container, 'image-mask');
    expect(mask.textContent).toBe('Zoom');
    expect(mask.className).toContain('bg-black/20');
    expect(mask.className).not.toContain('bg-black/45');
    fireEvent.click(mask);
    const dialog = getByRole('dialog');
    expect(dialog.dataset.slot).toBe('image-preview');
    expect(dialog.className).toContain('z-[2000]');
    expect(part(dialog, 'image-toolbar').className).toContain('gap-2');
  });
});

describe('Carousel', () => {
  it('marks viewport / track / slide / dots / dot / indicator / arrow', () => {
    const { container } = render(
      <Carousel
        arrows
        id="c1"
        className="rounded-xl"
        classNames={{ slide: 'p-2', dots: 'bottom-4', indicator: 'bg-primary' }}
        styles={{ arrow: { color: 'red' }, track: { gap: 4 } }}
      >
        <div>One</div>
        <div>Two</div>
      </Carousel>
    );
    const root = part(container, 'carousel');
    expect(root.id).toBe('c1');
    expect(root.className).toContain('rounded-xl');
    expect(part(container, 'carousel-viewport')).toBeTruthy();
    expect(part(container, 'carousel-track').style.gap).toBe('4px');
    expect(parts(container, 'carousel-slide')).toHaveLength(4); // loop copies included
    expect(part(container, 'carousel-slide').className).toContain('p-2');
    expect(part(container, 'carousel-dots').className).toContain('bottom-4');
    expect(part(container, 'carousel-dots').className).not.toContain('bottom-1.5');
    expect(parts(container, 'carousel-dot')).toHaveLength(2);
    expect(part(container, 'carousel-indicator').className).toContain('bg-primary');
    expect(parts(container, 'carousel-arrow')).toHaveLength(2);
    expect(part(container, 'carousel-arrow').style.color).toBe('red');
  });

  it('dotRender, own arrows and presets', () => {
    const { container } = render(
      <ConfigProvider components={{ Carousel: { arrows: true, dotRender: (i, on) => <i>{on ? `[${i}]` : i}</i> } }}>
        <Carousel prevArrow={<b>prev</b>} nextArrow={<b>next</b>}>
          <div>One</div>
          <div>Two</div>
        </Carousel>
      </ConfigProvider>
    );
    const dots = parts(container, 'carousel-dot');
    expect(dots[0].textContent).toBe('[0]');
    expect(dots[1].textContent).toBe('1');
    expect(part(container, 'carousel-indicator')).toBeNull();
    const arrows = parts(container, 'carousel-arrow');
    expect(arrows[0].textContent).toBe('prev');
    expect(arrows[1].textContent).toBe('next');
  });
});

describe('Barcode / QRCode / Watermark', () => {
  it('Barcode parts and presets', () => {
    const { container } = render(
      <ConfigProvider components={{ Barcode: { color: '#123456' } }}>
        <Barcode value="GR-001" id="bc" className="max-w-none" classNames={{ text: 'font-bold' }} styles={{ bars: { opacity: 0.8 } }} />
      </ConfigProvider>
    );
    const root = part(container, 'barcode');
    expect(root.id).toBe('bc');
    expect(root.getAttribute('class')).toContain('max-w-none');
    expect(root.getAttribute('class')).not.toContain('max-w-full');
    expect(part(container, 'barcode-bars').getAttribute('fill')).toBe('#123456');
    expect(part(container, 'barcode-bars').style.opacity).toBe('0.8');
    expect(part(container, 'barcode-text').getAttribute('class')).toContain('font-bold');
  });

  it('Barcode error part', () => {
    const { container } = render(<Barcode value="Ä" classNames={{ error: 'italic' }} />);
    expect(part(container, 'barcode-error').className).toContain('italic');
  });

  it('QRCode parts and presets', () => {
    const { container } = render(
      <ConfigProvider components={{ QRCode: { bordered: false } }}>
        <QRCode value="https://example.com" status="expired" onRefresh={() => {}} data-testid="q" classNames={{ status: 'bg-white', refresh: 'text-danger', code: 'opacity-90' }} />
      </ConfigProvider>
    );
    const root = part(container, 'qrcode');
    expect(root.dataset.testid).toBe('q');
    expect(root.className).not.toContain('border');
    expect(part(container, 'qrcode-code').getAttribute('class')).toContain('opacity-90');
    expect(part(container, 'qrcode-status').className).toContain('bg-white');
    expect(part(container, 'qrcode-status').className).not.toContain('bg-white/90');
    expect(part(container, 'qrcode-refresh').className).toContain('text-danger');
  });

  it('Watermark root, rest and presets', () => {
    const { container } = render(
      <ConfigProvider components={{ Watermark: { className: 'min-h-20' } }}>
        <Watermark content="CONFIDENTIAL" id="w1" style={{ padding: 4 }}>
          <p>Doc</p>
        </Watermark>
      </ConfigProvider>
    );
    const root = part(container, 'watermark');
    expect(root.id).toBe('w1');
    expect(root.className).toContain('min-h-20');
    expect(root.className).toContain('relative');
    expect(root.style.padding).toBe('4px');
  });
});

describe('Charts', () => {
  const data = [
    { month: 'Jan', type: 'A', value: 3 },
    { month: 'Jan', type: 'B', value: 4 },
    { month: 'Feb', type: 'A', value: 5 },
    { month: 'Feb', type: 'B', value: 2 },
  ];
  let rect;
  beforeEach(() => {
    // the drawing waits for a measured width
    rect = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 400, height: 300, top: 0, left: 0, right: 400, bottom: 300, x: 0, y: 0 });
  });
  afterEach(() => rect.mockRestore());

  it('Line: root / legend / legend-item / plot / axis / tooltip parts', () => {
    const { container } = render(
      <Line
        data={data}
        xField="month"
        yField="value"
        colorField="type"
        id="ch"
        className="p-2"
        classNames={{ legend: 'justify-end', 'legend-item': 'font-bold', axis: 'text-[10px]', tooltip: 'shadow-none' }}
        styles={{ plot: { background: 'red' } }}
      />
    );
    const root = part(container, 'chart');
    expect(root.id).toBe('ch');
    expect(root.className).toContain('p-2');
    expect(part(container, 'chart-legend').className).toContain('justify-end');
    expect(parts(container, 'chart-legend-item')).toHaveLength(2);
    expect(part(container, 'chart-legend-item').className).toContain('font-bold');
    const plot = part(container, 'chart-plot');
    expect(plot.style.background).toBe('red');
    expect(plot.style.height).toBe('300px');
    const axis = part(container, 'chart-axis');
    expect(axis.getAttribute('class')).toContain('text-[10px]');
    expect(axis.getAttribute('class')).not.toContain('text-[12px]');
    act(() => plot.focus());
    const tip = part(container, 'chart-tooltip');
    expect(tip.className).toContain('shadow-none');
    expect(tip.className).not.toContain('shadow-lg');
  });

  it('presets per chart type; own props win', () => {
    const { container } = render(
      <ConfigProvider components={{ Pie: { classNames: { legend: 'mt-6' } }, Area: { height: 200 } }}>
        <Pie data={[{ t: 'A', v: 1 }, { t: 'B', v: 2 }]} angleField="v" colorField="t" />
        <Area data={data} xField="month" yField="value" height={150} />
      </ConfigProvider>
    );
    const [pie, area] = parts(container, 'chart');
    expect(part(pie, 'chart-legend').className).toContain('mt-6');
    expect(part(area, 'chart-plot').style.height).toBe('150px');
  });

  it('Tiny and Gantt take parts too', () => {
    const { container } = render(
      <ConfigProvider components={{ 'Tiny.Line': { className: 'w-24' } }}>
        <Tiny.Line data={[1, 3, 2]} data-testid="tiny" styles={{ root: { opacity: 0.5 } }} />
        <Gantt tasks={[{ id: 1, name: 'Order chairs', start: '2026-01-05', end: '2026-01-09' }]} classNames={{ toolbar: 'bg-page', list: 'w-40' }} id="g1" />
      </ConfigProvider>
    );
    const [tiny, gantt] = parts(container, 'chart');
    expect(tiny.dataset.testid).toBe('tiny');
    expect(tiny.className).toContain('w-24');
    expect(tiny.style.opacity).toBe('0.5');
    expect(gantt.id).toBe('g1');
    expect(part(gantt, 'chart-toolbar').className).toContain('bg-page');
    expect(part(gantt, 'chart-list').className).toContain('w-40');
    expect(part(gantt, 'chart-plot')).toBeTruthy();
  });
});
