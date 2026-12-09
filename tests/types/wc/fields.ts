// Strict usage of <eui-input>, <eui-input-password>, <eui-input-search>, <eui-textarea> and <eui-select>.
import { EuiInput, EuiInputPassword, EuiInputSearch, EuiSelect, EuiTextarea } from '@klaveriuzent/essential-ui-wc';
import type { InputValueDetail } from '@klaveriuzent/essential-ui-wc/input.js';
import type { SelectChangeDetail, SelectOpenChangeDetail, SelectSearchDetail } from '@klaveriuzent/essential-ui-wc/select.js';

const input = document.createElement('eui-input');
const isInput: EuiInput = input;
input.name = 'vendor';
input.placeholder = 'Vendor name';
input.size = 'large';
input.variant = 'filled';
input.status = 'error';
input.allowClear = true;
input.showCount = true;
input.maxLength = 40;
input.prefixText = 'Rp';
input.addonAfter = '.co.id';
input.value = 'PT Alfa Jaya';
const text: string | undefined = input.value;
input.addEventListener('input', (e) => {
  const { value } = (e as CustomEvent<InputValueDetail>).detail;
  void value.toUpperCase();
});
input.addEventListener('change', (e) => void (e as CustomEvent<InputValueDetail>).detail.value);
input.focus();
input.select();

const password = document.querySelector('eui-input-password');
if (password) {
  const isPassword: EuiInputPassword = password;
  password.visibilityToggle = false;
  password.iconRender = (visible) => document.createTextNode(visible ? 'hide' : 'show');
  password.value = 'secret';
  void isPassword;
}

const search = document.createElement('eui-input-search');
const isSearch: EuiInputSearch = search;
search.enterButton = true;
search.enterButton = 'Find';
search.loading = true;
search.addEventListener('search', (e) => void (e as CustomEvent<InputValueDetail>).detail.value);

const area = document.createElement('eui-textarea');
const isArea: EuiTextarea = area;
area.rows = 3;
area.autoSize = { minRows: 2, maxRows: 6 };
area.autoSize = true;
area.value = 'Note';

const select = document.createElement('eui-select');
const isSelect: EuiSelect = select;
select.options = [
  { value: 'chair', label: 'Office chairs' },
  { label: 'Supplies', options: [{ value: 'toner', label: 'Printer toner', disabled: true }] },
];
select.mode = 'multiple';
select.value = ['chair'];
select.defaultValue = 'chair';
select.showSearch = true;
select.allowClear = true;
select.filterOption = (input2, option) => String(option.label).includes(input2);
select.columns = [{ title: 'Code', dataIndex: 'code', width: 80, align: 'right', render: (v) => String(v) }];
select.optionRender = (option, { selected, index }) => `${index}${selected ? '*' : ''}${String(option.label)}`;
select.popupRender = (menu) => menu;
select.tagRender = ({ label, onClose }) => {
  const b = document.createElement('button');
  b.textContent = String(label);
  b.addEventListener('click', (e) => onClose(e));
  return b;
};
select.size = 'small';
select.required = true;
const current = select.value;
select.addEventListener('change', (e) => {
  const { value, option } = (e as CustomEvent<SelectChangeDetail>).detail;
  void value;
  void option;
});
select.addEventListener('search', (e) => void (e as CustomEvent<SelectSearchDetail>).detail.value.length);
select.addEventListener('open-change', (e) => void (e as CustomEvent<SelectOpenChangeDetail>).detail.open);
select.open();
select.close();

void [isInput, text, isSearch, isArea, isSelect, current];
