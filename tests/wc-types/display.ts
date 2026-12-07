// Strict usage of <eui-tag>, <eui-checkable-tag>, <eui-badge> and <eui-alert>.
import { EuiAlert, EuiBadge, EuiCheckableTag, EuiTag } from '@klaveriuzent/essential-ui-wc';
import '@klaveriuzent/essential-ui-wc/tag.js';
import '@klaveriuzent/essential-ui-wc/badge.js';
import '@klaveriuzent/essential-ui-wc/alert.js';

const tag = document.querySelector('eui-tag');
if (tag) {
  const isTag: EuiTag = tag;
  tag.color = '#7c3aed';
  tag.variant = 'dot';
  tag.shape = 'round';
  tag.closable = true;
  tag.closeIcon = 'trash';
  tag.locale = { close: 'Tutup' };
  tag.classNames = { label: 'italic' };
  const variant: 'filled' | 'outlined' | 'solid' | 'dot' | undefined = tag.variant;
  tag.addEventListener('close', (e) => {
    const event: Event = (e as CustomEvent<{ event: MouseEvent }>).detail.event;
    if (event.type === 'click') e.preventDefault();
  });
  void isTag;
  void variant;
}

const checkable = document.createElement('eui-checkable-tag');
const isCheckable: EuiCheckableTag = checkable;
checkable.checked = true;
checkable.shape = 'default';
checkable.icon = 'star';
checkable.addEventListener('change', (e) => {
  const checked: boolean = (e as CustomEvent<{ checked: boolean }>).detail.checked;
  void checked;
});
checkable.append('Printer toner');
document.body.append(checkable);
checkable.updateComplete.then(() => checkable.focus());
void isCheckable;

const badge = document.createElement('eui-badge');
const isBadge: EuiBadge = badge;
badge.count = 5;
badge.count = 'New';
badge.dot = false;
badge.color = 'success';
badge.overflowCount = 99;
badge.showZero = true;
const count: number | string | undefined = badge.count;
void isBadge;
void count;

const alert = document.createElement('eui-alert');
const isAlert: EuiAlert = alert;
alert.type = 'warning';
alert.variant = 'soft';
alert.message = 'Budget almost used up';
alert.description = 'Office chairs: 92% of the yearly budget';
alert.showIcon = true;
alert.banner = false;
alert.closable = true;
alert.closeIcon = false;
alert.styles = { box: { padding: 12 } };
alert.addEventListener('close', (e) => e.preventDefault());
alert.addEventListener('after-close', () => alert.remove());
const type: 'success' | 'info' | 'warning' | 'error' | undefined = alert.type;
void isAlert;
void type;
