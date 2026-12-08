// Customization contract for the layout and navigation components: data-slot on parts, classNames /
// styles, className over defaults, rest props on the root, ConfigProvider `components` presets and the
// new render props.
import { describe, expect, it } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import AdminLayout from '@/components/AdminLayout/AdminLayout.tsx';
import AppHeader from '@/components/AppHeader/AppHeader.tsx';
import AppSidebar from '@/components/AppSidebar/AppSidebar.tsx';
import AppFooter from '@/components/AppFooter/AppFooter.tsx';
import Space from '@/components/Space/Space.tsx';
import { Col, Row } from '@/components/Grid/Grid.tsx';
import Splitter from '@/components/Splitter/Splitter.tsx';
import Breadcrumb from '@/components/Breadcrumb/Breadcrumb.tsx';
import Pagination from '@/components/Pagination/Pagination.tsx';
import Steps from '@/components/Steps/Steps.tsx';
import Dropdown from '@/components/Dropdown/Dropdown.tsx';
import Collapse from '@/components/Collapse/Collapse.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const parts = (root, name) => root.querySelectorAll(`[data-slot="${name}"]`);

describe('AdminLayout, AppHeader, AppSidebar, AppFooter', () => {
  const sidebarItems = [
    { key: 'home', label: 'Home' },
    { type: 'divider' },
    { type: 'group', label: 'Purchasing', children: [{ key: 'pr', label: 'Requests', children: [{ key: 'pr-list', label: 'List' }] }] },
  ];

  it('marks the parts of the whole shell', () => {
    const { container } = render(
      <AdminLayout
        id="shell"
        title="Dashboard"
        breadcrumb={[{ title: 'Home', href: '#/' }, { title: 'Dashboard' }]}
        classNames={{ content: 'p-0', title: 'text-xl' }}
        styles={{ main: { background: 'red' } }}
        header={<AppHeader data-testid="hdr" menuItems={[{ key: 'a', label: 'Reports' }]} selectedKeys={['a']} classNames={{ toggle: 'size-8' }} />}
        sider={<AppSidebar title="Portal" items={sidebarItems} defaultSelectedKeys={['home']} className="shadow-none" classNames={{ 'menu-item': 'rounded-none' }} />}
        footer={<AppFooter extra="v1" classNames={{ extra: 'block' }}>Footer</AppFooter>}
      >
        Content
      </AdminLayout>
    );
    const root = part(container, 'admin-layout');
    expect(root.id).toBe('shell');
    expect(part(container, 'admin-layout-main').style.background).toBe('red');
    expect(part(container, 'admin-layout-content').className).toContain('p-0');
    expect(part(container, 'admin-layout-content').className).not.toMatch(/\bpx-4\b/);
    expect(part(container, 'admin-layout-title').className).toContain('text-xl');
    expect(part(container, 'admin-layout-title').className).not.toContain('text-[1.75rem]');
    expect(part(container, 'admin-layout-page-header')).toBeTruthy();
    expect(part(container, 'admin-layout-backdrop')).toBeTruthy();

    const header = part(container, 'app-header');
    expect(header.dataset.testid).toBe('hdr');
    expect(part(header, 'app-header-toggle').className).toContain('size-8');
    expect(part(header, 'app-header-toggle').className).not.toContain('size-10');
    expect(part(header, 'app-header-menu-item').textContent).toBe('Reports');
    expect(part(header, 'app-header-actions')).toBeTruthy();

    const sider = part(container, 'app-sidebar');
    expect(sider.className).toContain('shadow-none');
    expect(sider.className).not.toContain('shadow-lg');
    expect(sider.style.getPropertyValue('--sider-width')).toBe('250px');
    for (const name of ['brand', 'logo', 'title', 'menu', 'icon', 'label', 'arrow', 'submenu', 'group', 'group-title', 'divider']) {
      expect(part(sider, `app-sidebar-${name}`), name).toBeTruthy();
    }
    const item = part(sider, 'app-sidebar-menu-item');
    expect(item.className).toContain('rounded-none');
    expect(item.className).not.toContain('rounded-md');

    const footer = part(container, 'app-footer');
    expect(part(footer, 'app-footer-content').textContent).toBe('Footer');
    expect(part(footer, 'app-footer-extra').className).toContain('block');
    expect(part(footer, 'app-footer-extra').className).not.toContain('hidden');
  });

  it('menuItemRender draws the content of menu items', () => {
    const { container } = render(
      <AdminLayout
        header={<AppHeader menuItems={[{ key: 'a', label: 'Reports' }]} selectedKeys={['a']} menuItemRender={(m, { active }) => `${m.label}${active ? ' (on)' : ''}`} />}
        sider={
          <AppSidebar
            title="Portal"
            items={[{ key: 'home', label: 'Home' }, { key: 'pr', label: 'Requests' }]}
            defaultSelectedKeys={['home']}
            menuItemRender={(item, { active, collapsed, level }) => `${item.label}:${active}:${collapsed}:${level}`}
          />
        }
      >
        x
      </AdminLayout>
    );
    expect(part(container, 'app-header-menu-item').textContent).toBe('Reports (on)');
    const labels = [...parts(container, 'app-sidebar-label')].map((n) => n.textContent);
    expect(labels).toEqual(['Home:true:false:0', 'Requests:false:false:0']);
  });

  it('takes presets from ConfigProvider; own props win', () => {
    const { container } = render(
      <ConfigProvider components={{ AppSidebar: { width: 300, classNames: { title: 'font-bold' } }, AppFooter: { className: 'p-2' } }}>
        <AdminLayout sider={<AppSidebar title="Portal" collapsedWidth={60} />} footer={<AppFooter className="p-6">F</AppFooter>}>
          x
        </AdminLayout>
      </ConfigProvider>
    );
    const sider = part(container, 'app-sidebar');
    expect(sider.style.getPropertyValue('--sider-width')).toBe('300px');
    expect(sider.style.getPropertyValue('--sider-collapsed-width')).toBe('60px');
    expect(part(sider, 'app-sidebar-title').className).toContain('font-bold');
    const footer = part(container, 'app-footer');
    expect(footer.className).toContain('p-6');
    expect(footer.className).not.toMatch(/\bp-[24]\b/);
  });
});

describe('Space', () => {
  it('marks items and split, takes classNames / styles and rest', () => {
    const { container } = render(
      <Space id="s1" className="flex" split="|" classNames={{ item: 'grow' }} styles={{ split: { color: 'red' } }} style={{ padding: 4 }}>
        <span>A</span>
        <span>B</span>
      </Space>
    );
    const root = part(container, 'space');
    expect(root.id).toBe('s1');
    expect(root.className).toContain('flex');
    expect(root.className).not.toContain('inline-flex');
    expect(root.style.padding).toBe('4px');
    expect(root.style.columnGap).toBe('8px');
    expect(parts(container, 'space-item')).toHaveLength(2);
    expect(part(container, 'space-item').className).toContain('grow');
    expect(part(container, 'space-split').style.color).toBe('red');
  });

  it('takes presets from ConfigProvider; own props win', () => {
    const { container } = render(
      <ConfigProvider components={{ Space: { size: 'large', classNames: { item: 'grow' } } }}>
        <Space>
          <i>a</i>
        </Space>
        <Space size={4}>
          <i>b</i>
        </Space>
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'space');
    expect(a.style.columnGap).toBe('24px');
    expect(part(a, 'space-item').className).toContain('grow');
    expect(b.style.columnGap).toBe('4px');
  });
});

describe('Row / Col', () => {
  it('marks root and merges classes, styles, rest and presets', () => {
    const { container } = render(
      <ConfigProvider components={{ Row: { className: 'items-center' }, Col: { classNames: { root: 'bg-page' } } }}>
        <Row id="r" gutter={16} className="flex-nowrap" styles={{ root: { color: 'red' } }}>
          <Col span={12} className="min-h-0" style={{ color: 'blue' }}>
            A
          </Col>
        </Row>
      </ConfigProvider>
    );
    const row = part(container, 'row');
    expect(row.id).toBe('r');
    expect(row.className).toContain('flex-nowrap');
    expect(row.className).not.toContain('flex-wrap');
    expect(row.className).toContain('items-center');
    expect(row.style.color).toBe('red');
    expect(row.style.marginInline).toBe('-8px');
    const col = part(container, 'col');
    expect(col.className).toContain('bg-page');
    expect(col.className).toContain('min-h-0');
    expect(col.className).not.toContain('min-h-px');
    expect(col.style.color).toBe('blue');
    expect(col.style.maxWidth).toBe('50%');
  });
});

describe('Splitter', () => {
  it('marks panel, divider, handle and collapse; handleRender replaces the grip', () => {
    const { container } = render(
      <Splitter id="sp" className="h-64" classNames={{ divider: 'bg-danger', panel: 'p-2' }} styles={{ handle: { color: 'red' } }} handleRender={({ index }) => <b>grip {index}</b>}>
        <Splitter.Panel collapsible className="bg-page" style={{ color: 'blue' }}>
          A
        </Splitter.Panel>
        <Splitter.Panel>B</Splitter.Panel>
      </Splitter>
    );
    const root = part(container, 'splitter');
    expect(root.id).toBe('sp');
    expect(root.className).toContain('h-64');
    expect(root.className).not.toContain('h-full');
    const panels = parts(container, 'splitter-panel');
    expect(panels).toHaveLength(2);
    expect(panels[0].className).toContain('p-2');
    expect(panels[0].className).toContain('bg-page');
    expect(panels[0].style.color).toBe('blue');
    expect(part(container, 'splitter-divider').className).toContain('bg-danger');
    expect(part(container, 'splitter-divider').className).not.toContain('bg-line ');
    expect(part(container, 'splitter-handle').textContent).toBe('grip 0');
    expect(part(container, 'splitter-handle').style.color).toBe('red');
    expect(part(container, 'splitter-collapse')).toBeTruthy();
  });

  it('takes presets from ConfigProvider', () => {
    const { container } = render(
      <ConfigProvider components={{ Splitter: { layout: 'vertical', classNames: { divider: 'bg-danger' } } }}>
        <Splitter>
          <Splitter.Panel>A</Splitter.Panel>
          <Splitter.Panel>B</Splitter.Panel>
        </Splitter>
      </ConfigProvider>
    );
    expect(part(container, 'splitter').className).toContain('flex-col');
    expect(part(container, 'splitter-divider').className).toContain('bg-danger');
  });
});

describe('Breadcrumb', () => {
  const items = [{ title: 'Home', href: '#/' }, { title: 'Plain' }, { title: 'Now' }];

  it('marks its parts and takes classNames / styles / rest', () => {
    const { container } = render(
      <Breadcrumb id="b" className="text-base" items={items} classNames={{ link: 'text-primary', separator: 'mx-3' }} styles={{ current: { color: 'red' } }} />
    );
    const root = part(container, 'breadcrumb');
    expect(root.id).toBe('b');
    expect(root.getAttribute('aria-label')).toBe('Breadcrumb');
    expect(root.className).toContain('text-base');
    expect(root.className).not.toContain('text-sm');
    expect(part(container, 'breadcrumb-list')).toBeTruthy();
    expect(parts(container, 'breadcrumb-item')).toHaveLength(3);
    expect(part(container, 'breadcrumb-link').className).toContain('text-primary');
    expect(part(container, 'breadcrumb-text').textContent).toBe('Plain');
    expect(part(container, 'breadcrumb-current').style.color).toBe('red');
    const sep = part(container, 'breadcrumb-separator');
    expect(sep.className).toContain('mx-3');
    expect(sep.className).not.toContain('mx-1.5');
  });

  it('takes presets from ConfigProvider; own separator wins', () => {
    const { container } = render(
      <ConfigProvider components={{ Breadcrumb: { separator: '/', classNames: { item: 'font-bold' } } }}>
        <Breadcrumb items={items} />
        <Breadcrumb items={items} separator=">" />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'breadcrumb');
    expect(part(a, 'breadcrumb-separator').textContent).toBe('/');
    expect(part(a, 'breadcrumb-item').className).toContain('font-bold');
    expect(part(b, 'breadcrumb-separator').textContent).toBe('>');
  });
});

describe('Pagination', () => {
  it('marks its parts and takes classNames / styles / rest', () => {
    const { container } = render(
      <Pagination
        id="pg"
        total={500}
        defaultCurrent={8}
        showQuickJumper
        showTotal={(t) => `${t} items`}
        className="justify-start"
        classNames={{ item: 'rounded-none', 'item-active': 'bg-primary text-white', total: 'font-bold' }}
        styles={{ prev: { color: 'red' } }}
      />
    );
    const root = part(container, 'pagination');
    expect(root.id).toBe('pg');
    expect(root.className).toContain('justify-start');
    expect(root.className).not.toContain('justify-end');
    expect(part(container, 'pagination-total').className).toContain('font-bold');
    expect(part(container, 'pagination-prev').style.color).toBe('red');
    expect(part(container, 'pagination-next')).toBeTruthy();
    expect(parts(container, 'pagination-jump')).toHaveLength(2);
    expect(part(container, 'pagination-quick-jumper')).toBeTruthy();
    const items = [...parts(container, 'pagination-item')];
    expect(items[0].className).toContain('rounded-none');
    expect(items[0].className).not.toContain('rounded-md');
    const active = container.querySelector('[aria-current="page"]');
    expect(active.dataset.slot).toBe('pagination-item');
    expect(active.className).toContain('bg-primary');
    expect(active.className).toContain('text-white');
  });

  it('itemRender replaces buttons and gets page / type / element', () => {
    const calls = [];
    const { container } = render(
      <Pagination
        total={200}
        defaultCurrent={6}
        itemRender={(page, type, el) => {
          calls.push(type);
          return type === 'prev' ? <a href="#prev">Back</a> : el;
        }}
      />
    );
    expect(container.querySelector('a[href="#prev"]').textContent).toBe('Back');
    expect(part(container, 'pagination-prev')).toBeNull();
    expect(calls).toEqual(expect.arrayContaining(['prev', 'next', 'page', 'jump-prev', 'jump-next']));
    // the original element still works
    fireEvent.click(container.querySelector('[data-slot="pagination-item"]'));
    expect(container.querySelector('[aria-current="page"]').textContent).toBe('1');
  });

  it('takes presets from ConfigProvider; own props win', () => {
    const { container } = render(
      <ConfigProvider components={{ Pagination: { align: 'start', size: 'small' } }}>
        <Pagination total={30} />
        <Pagination total={30} align="center" />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'pagination');
    expect(a.className).toContain('justify-start');
    expect(part(a, 'pagination-item').className).toContain('h-6');
    expect(b.className).toContain('justify-center');
  });

  it('minimal variant marks page-of', () => {
    const { container } = render(<Pagination total={50} variant="minimal" classNames={{ 'page-of': 'font-bold' }} />);
    expect(part(container, 'pagination-page-of').className).toContain('font-bold');
  });
});

describe('Steps', () => {
  const items = [
    { title: 'Draft', description: 'Created' },
    { title: 'Review', subTitle: '2 days', className: 'opacity-90', style: { color: 'blue' } },
    { title: 'Done' },
  ];

  it('marks the numbered parts and takes classNames / styles / rest', () => {
    const { container } = render(
      <Steps id="st" type="numbered" current={1} items={items} className="gap-4" classNames={{ title: 'text-lg', connector: 'bg-danger' }} styles={{ icon: { color: 'red' } }} />
    );
    const root = part(container, 'steps');
    expect(root.id).toBe('st');
    expect(root.className).toContain('gap-4');
    const its = parts(container, 'steps-item');
    expect(its).toHaveLength(3);
    expect(its[1].className).toContain('opacity-90');
    expect(its[1].style.color).toBe('blue');
    expect(part(container, 'steps-title').className).toContain('text-lg');
    expect(part(container, 'steps-title').className).not.toContain('text-base');
    expect(part(container, 'steps-icon').style.color).toBe('red');
    expect(part(container, 'steps-description').textContent).toBe('Created');
    expect(part(container, 'steps-subtitle').textContent).toBe('2 days');
    expect(parts(container, 'steps-connector')).toHaveLength(2);
    expect(part(container, 'steps-connector').className).toContain('bg-danger');
  });

  it('marks the bar parts', () => {
    const { container } = render(<Steps current={1} items={items} classNames={{ 'bar-fill': 'bg-success', label: 'normal-case' }} />);
    expect(parts(container, 'steps-bar')).toHaveLength(3);
    expect(part(container, 'steps-bar-fill').className).toContain('bg-success');
    expect(part(container, 'steps-bar-fill').className).not.toContain('bg-primary');
    expect(part(container, 'steps-label').className).toContain('normal-case');
  });

  it('progressDot as a function draws each dot', () => {
    const { container } = render(
      <Steps current={1} items={items} progressDot={(dot, { index, status }) => <span className="custom-dot">{`${index}-${status}`}</span>} />
    );
    const dots = [...container.querySelectorAll('.custom-dot')].map((n) => n.textContent);
    expect(dots).toEqual(['0-finish', '1-process', '2-wait']);
  });

  it('takes presets from ConfigProvider; own props win', () => {
    const { container } = render(
      <ConfigProvider components={{ Steps: { type: 'numbered', size: 'small' } }}>
        <Steps items={items} />
        <Steps items={items} type="bar" />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'steps');
    expect(part(a, 'steps-icon').className).toContain('size-6');
    expect(part(b, 'steps-bar')).toBeTruthy();
  });
});

describe('Dropdown', () => {
  it('Dropdown.Button puts className and style on the whole button group', () => {
    const { container } = render(
      <Dropdown.Button className="ml-2" style={{ marginTop: 3 }} menu={{ items: [{ key: 'a', label: 'Edit' }] }}>
        Simpan
      </Dropdown.Button>
    );
    const group = container.firstElementChild;
    expect(group.className).toContain('ml-2');
    expect(group.className).toContain('inline-flex');
    expect(group.style.marginTop).toBe('3px');
    expect(group.querySelectorAll('button').length).toBe(2);
    expect(group.querySelector('.ml-2')).toBeNull();
  });

  const menu = {
    items: [
      { key: 'a', label: 'Edit', extra: 'Ctrl+E' },
      { type: 'divider' },
      { type: 'group', label: 'More', children: [{ key: 'b', label: 'Copy' }] },
    ],
  };

  it('marks trigger and popup parts; classNames.popup and popupClassName reach the portal', () => {
    const { container } = render(
      <Dropdown
        open
        arrow
        menu={menu}
        id="dd"
        className="flex"
        popupClassName="z-[2000]"
        classNames={{ popup: 'mt-1', item: 'px-1', divider: 'my-2' }}
        styles={{ menu: { minWidth: 300 }, label: { color: 'red' } }}
      >
        <button type="button">Open</button>
      </Dropdown>
    );
    const root = part(container, 'dropdown');
    expect(root.id).toBe('dd');
    expect(root.className).toContain('flex');
    expect(root.className).not.toContain('inline-flex');
    const popup = part(document.body, 'dropdown-popup');
    expect(popup.className).toContain('mt-1');
    expect(popup.className).toContain('z-[2000]');
    expect(popup.className).not.toContain('z-[1050]');
    expect(popup.style.position).toBe('fixed');
    expect(part(popup, 'dropdown-menu').style.minWidth).toBe('300px');
    const item = part(popup, 'dropdown-item');
    expect(item.className).toContain('px-1');
    expect(item.className).not.toContain('px-3');
    expect(part(popup, 'dropdown-label').style.color).toBe('red');
    expect(part(popup, 'dropdown-extra').textContent).toBe('Ctrl+E');
    expect(part(popup, 'dropdown-divider').className).toContain('my-2');
    expect(part(popup, 'dropdown-group')).toBeTruthy();
    expect(part(popup, 'dropdown-group-title').textContent).toBe('More');
    expect(part(popup, 'dropdown-arrow').style.width).toBe('10px');
  });

  it('takes presets from ConfigProvider; own props win', () => {
    render(
      <ConfigProvider components={{ Dropdown: { classNames: { item: 'py-3' } } }}>
        <Dropdown open menu={menu} classNames={{ item: 'py-0' }}>
          <button type="button">Open</button>
        </Dropdown>
      </ConfigProvider>
    );
    const item = part(document.body, 'dropdown-item');
    expect(item.className).toContain('py-0');
    expect(item.className).not.toContain('py-3');
  });
});

describe('Collapse', () => {
  const items = [
    { key: 'a', label: 'Shipping', children: 'Body A', extra: 'x' },
    { key: 'b', label: 'Payment', children: 'Body B', className: 'border-danger', style: { color: 'blue' }, classNames: { header: 'bg-page' } },
  ];

  it('marks its parts; per-item className / style / classNames go over the Collapse ones', () => {
    const { container } = render(
      <Collapse
        id="co"
        defaultActiveKey={['a']}
        items={items}
        className="gap-4"
        classNames={{ header: 'px-2', content: 'p-0' }}
        styles={{ label: { color: 'red' } }}
        expandIconPosition="end"
        expandIcon={({ isActive }) => <span className="ico">{isActive ? '-' : '+'}</span>}
      />
    );
    const root = part(container, 'collapse');
    expect(root.id).toBe('co');
    expect(root.className).toContain('gap-4');
    expect(root.className).not.toContain('gap-2');
    const its = parts(container, 'collapse-item');
    expect(its).toHaveLength(2);
    expect(its[0].dataset.open).toBe('true');
    expect(its[1].className).toContain('border-danger');
    expect(its[1].style.color).toBe('blue');
    const headers = parts(container, 'collapse-header');
    expect(headers[0].className).toContain('px-2');
    expect(headers[0].className).not.toContain('px-4');
    expect(headers[1].className).toContain('bg-page');
    expect(headers[1].className).toContain('px-2');
    // the icon comes last with expandIconPosition="end"
    expect(headers[0].lastElementChild.dataset.slot).toBe('collapse-icon');
    expect([...container.querySelectorAll('.ico')].map((n) => n.textContent)).toEqual(['-', '+']);
    expect(part(container, 'collapse-label').style.color).toBe('red');
    expect(part(container, 'collapse-extra').textContent).toBe('x');
    expect(part(container, 'collapse-panel')).toBeTruthy();
    expect(part(container, 'collapse-content').className).toContain('p-0');
  });

  it('takes presets from ConfigProvider; own props win', () => {
    const { container } = render(
      <ConfigProvider components={{ Collapse: { size: 'small', accordion: true } }}>
        <Collapse items={items} />
        <Collapse items={items} size="large" />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'collapse');
    expect(part(a, 'collapse-header').className).toContain('py-1.5');
    expect(part(b, 'collapse-header').className).toContain('py-4');
  });
});
