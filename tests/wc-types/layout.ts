// Strict TypeScript use of <eui-card> and <eui-tabs>: typed props, events and methods.
import { EuiCard, EuiTabs } from '@klaveriuzent/essential-ui-wc';
import '@klaveriuzent/essential-ui-wc/card.js';
import '@klaveriuzent/essential-ui-wc/tabs.js';

const card = document.querySelector('eui-card');
if (card) {
  const isCard: EuiCard = card;
  card.title = 'Purchase request PR-0012';
  card.variant = 'accent';
  card.color = 'success';
  card.size = 'small';
  card.hoverable = true;
  card.tools = ['collapse', 'maximize', 'reload', 'close'];
  card.toolLabels = { reload: 'Refresh' };
  card.defaultCollapsed = false;
  card.classNames = { body: 'p-0' };
  const size: 'default' | 'small' = card.size;
  const collapsed: boolean | undefined = card.collapsed;
  card.addEventListener('collapse', (e) => {
    const detail = (e as CustomEvent<{ collapsed: boolean }>).detail;
    console.log(detail.collapsed);
  });
  card.addEventListener('reload', (e) => {
    const detail = (e as CustomEvent<{ waitUntil: (promise: PromiseLike<unknown>) => void }>).detail;
    detail.waitUntil(Promise.resolve());
  });
  card.addEventListener('close', (e) => e.preventDefault());
  void isCard;
  void size;
  void collapsed;
}

const tabs = document.createElement('eui-tabs');
const isTabs: EuiTabs = tabs;
tabs.items = [
  { key: 'general', label: 'General' },
  { key: 'items', label: 'Items', icon: 'list', closable: false },
  { key: 'notes', label: 'Notes', children: 'No notes yet', disabled: true, classNames: { panel: 'p-2' } },
];
tabs.type = 'editable-card';
tabs.size = 'large';
tabs.tabPosition = 'left';
tabs.centered = true;
tabs.defaultActiveKey = 'items';
tabs.indicator = { size: 24, align: 'center' };
tabs.locale = { add: 'Add tab', close: (label) => `Close ${label}` };
const position: 'top' | 'left' | 'right' | 'bottom' = tabs.tabPosition;
tabs.addEventListener('change', (e) => {
  const { activeKey } = (e as CustomEvent<{ activeKey: string }>).detail;
  tabs.activeKey = activeKey;
});
tabs.addEventListener('edit', (e) => {
  const { targetKey, action } = (e as CustomEvent<{ targetKey: string | undefined; action: 'add' | 'remove' }>).detail;
  if (action === 'remove') tabs.items = tabs.items.filter((i) => i.key !== targetKey);
});
const panel = document.createElement('div');
panel.slot = 'general';
tabs.append(panel);
document.body.append(tabs);
tabs.updateComplete.then(() => tabs.focus());
void isTabs;
void position;
