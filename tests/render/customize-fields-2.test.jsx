// Customization contract for AutoComplete, Cascader, TreeSelect, TimePicker (+ RangePicker), InputNumber,
// CurrencyInput, TagInput, InputOTP and ColorPicker: data-slot on every part (portal popups too),
// classNames / styles per part, ConfigProvider `components` presets, and the new render props.
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.jsx';
import Form from '@/components/Form/Form.jsx';
import AutoComplete from '@/components/AutoComplete/AutoComplete.jsx';
import Cascader from '@/components/Cascader/Cascader.jsx';
import TreeSelect from '@/components/TreeSelect/TreeSelect.jsx';
import TimePicker from '@/components/TimePicker/TimePicker.jsx';
import InputNumber from '@/components/InputNumber/InputNumber.jsx';
import CurrencyInput from '@/components/CurrencyInput/CurrencyInput.jsx';
import TagInput from '@/components/TagInput/TagInput.jsx';
import InputOTP from '@/components/InputOTP/InputOTP.jsx';
import ColorPicker from '@/components/ColorPicker/ColorPicker.jsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const parts = (root, name) => [...root.querySelectorAll(`[data-slot="${name}"]`)];

const ITEMS = ['Kursi kantor', 'Kursi lipat', 'Meja kerja'];

describe('AutoComplete', () => {
  it('marks its parts, the portal popup included, and takes classNames / styles', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <AutoComplete
        options={[{ value: 'Kursi kantor', description: 'Ergonomis' }, 'Kursi lipat']}
        prefix="@"
        allowClear
        defaultValue="Ku"
        aria-label="Barang"
        data-testid="ac"
        className="w-48 rounded-none"
        style={{ marginTop: 4 }}
        classNames={{ input: 'italic', prefix: 'text-danger', popup: 'rounded-xl', option: 'py-3', description: 'text-primary' }}
        styles={{ popup: { minWidth: 280 }, option: { letterSpacing: '1px' } }}
        popupClassName="shadow-none"
      />
    );
    const root = part(container, 'auto-complete');
    expect(root).toBe(screen.getByTestId('ac'));
    expect(root.style.marginTop).toBe('4px');
    expect(root.className).toContain('w-48');
    expect(root.className).not.toMatch(/\bw-full\b/);
    expect(root.className).not.toContain('rounded-md');
    expect(part(root, 'auto-complete-input').className).toContain('italic');
    expect(part(root, 'auto-complete-prefix').className).toContain('text-danger');
    expect(part(root, 'auto-complete-clear')).not.toBeNull();

    await user.click(screen.getByRole('combobox'));
    const popup = part(document.body, 'auto-complete-popup');
    expect(popup).toHaveAttribute('data-popup');
    expect(popup.className).toContain('rounded-xl');
    expect(popup.className).toContain('shadow-none');
    expect(popup.className).not.toContain('rounded-md');
    expect(popup.style.minWidth).toBe('280px');
    expect(popup.style.position).toBe('fixed');
    expect(part(popup, 'auto-complete-list')).not.toBeNull();
    const opts = parts(popup, 'auto-complete-option');
    expect(opts).toHaveLength(2);
    expect(opts[0].className).toContain('py-3');
    expect(opts[0].className).not.toContain('py-1.5');
    expect(opts[0].style.letterSpacing).toBe('1px');
    expect(part(popup, 'auto-complete-description').className).toContain('text-primary');
  });

  it('optionRender, popupRender and the empty part', async () => {
    const user = userEvent.setup();
    render(
      <AutoComplete
        options={ITEMS}
        aria-label="Barang"
        optionRender={(o, { index }) => `${index + 1}. ${o.label}`}
        popupRender={(menu) => (
          <>
            {menu}
            <div>Tambah barang</div>
          </>
        )}
        notFoundContent="Tidak ada"
        classNames={{ empty: 'font-bold' }}
      />
    );
    const input = screen.getByRole('combobox');
    await user.click(input);
    expect(screen.getByText('1. Kursi kantor')).toBeInTheDocument();
    expect(screen.getByText('Tambah barang')).toBeInTheDocument();
    await user.type(input, 'zzz');
    expect(part(document.body, 'auto-complete-empty')).toHaveTextContent('Tidak ada');
    expect(part(document.body, 'auto-complete-empty').className).toContain('font-bold');
  });

  it('takes a ConfigProvider preset; own props and the Form size win', () => {
    const { container } = render(
      <ConfigProvider components={{ AutoComplete: { size: 'small', placeholder: 'Cari', className: 'w-40' } }}>
        <AutoComplete options={ITEMS} aria-label="A" />
        <AutoComplete options={ITEMS} aria-label="B" size="large" placeholder="Own" className="w-60" />
        <Form size="large">
          <AutoComplete options={ITEMS} aria-label="C" />
        </Form>
      </ConfigProvider>
    );
    const [a, b, c] = parts(container, 'auto-complete');
    expect(a.className).toContain('h-6');
    expect(a.className).toContain('w-40');
    expect(part(a, 'auto-complete-input')).toHaveAttribute('placeholder', 'Cari');
    expect(b.className).toContain('h-10');
    expect(b.className).toContain('w-60');
    expect(b.className).not.toContain('w-40');
    expect(part(b, 'auto-complete-input')).toHaveAttribute('placeholder', 'Own');
    expect(c.className).toContain('h-10');
  });
});

const PLANTS = [
  {
    value: 'alfa',
    label: 'PT Alfa Jaya',
    children: [
      { value: 'p1', label: 'Plant Cikarang', children: [{ value: 'g1', label: 'Gudang A' }] },
      { value: 'p2', label: 'Plant Medan' },
    ],
  },
  { value: 'beta', label: 'CV Beta Mandiri' },
];

describe('Cascader', () => {
  it('marks its parts and the popup columns; classNames / styles per part', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Cascader
        options={PLANTS}
        defaultValue={['alfa', 'p1', 'g1']}
        allowClear
        aria-label="Lokasi"
        data-testid="cas"
        className="w-64 rounded-none"
        classNames={{ value: 'font-bold', arrow: 'text-danger', popup: 'rounded-xl', column: 'w-56', option: 'py-3' }}
        styles={{ popup: { zIndex: 9 }, column: { maxWidth: 300 } }}
      />
    );
    const root = part(container, 'cascader');
    expect(root).toBe(screen.getByTestId('cas'));
    expect(root.className).toContain('w-64');
    expect(root.className).not.toMatch(/\bw-full\b/);
    expect(root.className).not.toContain('rounded-md');
    expect(part(root, 'cascader-value')).toHaveTextContent('PT Alfa Jaya / Plant Cikarang / Gudang A');
    expect(part(root, 'cascader-value').className).toContain('font-bold');
    expect(part(root, 'cascader-arrow').className).toContain('text-danger');
    expect(part(root, 'cascader-clear')).not.toBeNull();

    await user.click(root);
    const popup = part(document.body, 'cascader-popup');
    expect(popup.className).toContain('rounded-xl');
    expect(popup.className).not.toContain('rounded-md');
    expect(popup.style.zIndex).toBe('9');
    const cols = parts(popup, 'cascader-column');
    expect(cols).toHaveLength(3);
    expect(cols[0].className).toContain('w-56');
    expect(cols[0].className).not.toContain('w-44');
    expect(cols[0].style.maxWidth).toBe('300px');
    expect(part(popup, 'cascader-option').className).toContain('py-3');
  });

  it('optionRender, displayRender, popupRender and the search list / empty parts', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Cascader
        options={PLANTS}
        defaultValue={['alfa', 'p2']}
        showSearch
        aria-label="Lokasi"
        displayRender={(labels) => labels.at(-1)}
        optionRender={(o, { level }) => `${level}-${o.label}`}
        popupRender={(menu) => (
          <>
            {menu}
            <div>Kelola lokasi</div>
          </>
        )}
        notFoundContent="Tidak ketemu"
        classNames={{ placeholder: 'italic', search: 'text-xs', list: 'p-0' }}
      />
    );
    expect(part(container, 'cascader-value')).toHaveTextContent('Plant Medan');
    expect(part(container, 'cascader-search').className).toContain('text-xs');
    const input = screen.getByRole('combobox');
    await user.click(input);
    expect(screen.getByText('0-PT Alfa Jaya')).toBeInTheDocument();
    expect(screen.getByText('1-Plant Medan')).toBeInTheDocument();
    expect(screen.getByText('Kelola lokasi')).toBeInTheDocument();
    await user.type(input, 'xyz');
    expect(part(document.body, 'cascader-list').className).not.toMatch(/\bp-1\b/);
    expect(part(document.body, 'cascader-empty')).toHaveTextContent('Tidak ketemu');
  });

  it('takes a ConfigProvider preset; own props win', () => {
    const { container } = render(
      <ConfigProvider components={{ Cascader: { size: 'small', placeholder: 'Pilih lokasi', classNames: { placeholder: 'italic' } } }}>
        <Cascader options={PLANTS} aria-label="A" />
        <Cascader options={PLANTS} aria-label="B" size="large" placeholder="Own" classNames={{ placeholder: 'not-italic' }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'cascader');
    expect(a.className).toContain('h-6');
    expect(part(a, 'cascader-placeholder')).toHaveTextContent('Pilih lokasi');
    expect(part(a, 'cascader-placeholder').className).toContain('italic');
    expect(b.className).toContain('h-10');
    expect(part(b, 'cascader-placeholder')).toHaveTextContent('Own');
    expect(part(b, 'cascader-placeholder').className).toContain('not-italic');
  });
});

const COST_CENTERS = [
  {
    key: 'ops',
    title: 'Operasional',
    children: [
      { key: 'ops-1', title: 'Gudang' },
      { key: 'ops-2', title: 'Transport' },
    ],
  },
  { key: 'fin', title: 'Keuangan' },
];

describe('TreeSelect', () => {
  it('marks its parts, the popup and the tree; classNames / styles per part', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <TreeSelect
        treeData={COST_CENTERS}
        multiple
        maxTagCount={1}
        defaultValue={['ops-1', 'fin']}
        aria-label="Pusat biaya"
        data-testid="ts"
        treeDefaultExpandAll
        className="w-72"
        classNames={{ tag: 'bg-primary/10', more: 'font-bold', popup: 'rounded-xl', tree: 'text-xs' }}
        styles={{ popup: { zIndex: 7 } }}
        popupClassName="shadow-none"
      />
    );
    const root = part(container, 'tree-select');
    expect(root).toBe(screen.getByTestId('ts'));
    expect(root.className).toContain('w-72');
    expect(root.className).not.toMatch(/\bw-full\b/);
    expect(parts(root, 'tree-select-tag').map((t) => t.textContent)).toEqual(['Gudang']);
    expect(part(root, 'tree-select-tag').className).toContain('bg-primary/10');
    expect(part(root, 'tree-select-more')).toHaveTextContent('+1');
    expect(part(root, 'tree-select-more').className).toContain('font-bold');
    expect(part(root, 'tree-select-search')).not.toBeNull();

    await user.click(screen.getByRole('combobox'));
    const popup = part(document.body, 'tree-select-popup');
    expect(popup.className).toContain('rounded-xl');
    expect(popup.className).toContain('shadow-none');
    expect(popup.style.zIndex).toBe('7');
    expect(popup.querySelector('[role="tree"]').className).toContain('text-xs');
  });

  it('treeTitleRender, notFoundContent and popupRender', async () => {
    const user = userEvent.setup();
    render(
      <TreeSelect
        treeData={COST_CENTERS}
        showSearch
        aria-label="Pusat biaya"
        treeTitleRender={(node) => `[${node.title}]`}
        notFoundContent="Tidak ada pusat biaya"
        popupRender={(menu) => (
          <>
            {menu}
            <div>Tambah pusat biaya</div>
          </>
        )}
      />
    );
    const input = screen.getByRole('combobox');
    await user.click(input);
    expect(screen.getByText('[Operasional]')).toBeInTheDocument();
    expect(screen.getByText('Tambah pusat biaya')).toBeInTheDocument();
    await user.type(input, 'zzz');
    expect(screen.getByText('Tidak ada pusat biaya')).toBeInTheDocument();
  });

  it('takes a ConfigProvider preset; own props win', () => {
    const { container } = render(
      <ConfigProvider components={{ TreeSelect: { size: 'small', placeholder: 'Pilih', classNames: { placeholder: 'italic' } } }}>
        <TreeSelect treeData={COST_CENTERS} aria-label="A" />
        <TreeSelect treeData={COST_CENTERS} aria-label="B" size="large" placeholder="Own" />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'tree-select');
    expect(a.className).toContain('h-6');
    expect(part(a, 'tree-select-placeholder')).toHaveTextContent('Pilih');
    expect(part(a, 'tree-select-placeholder').className).toContain('italic');
    expect(b.className).toContain('h-10');
    expect(part(b, 'tree-select-placeholder')).toHaveTextContent('Own');
  });
});

describe('TimePicker', () => {
  it('marks the field and popup parts; classNames / styles; rest stays on the input', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <TimePicker
        aria-label="Jam"
        defaultValue="08:30"
        data-testid="tp-input"
        className="w-40 rounded-none"
        style={{ marginTop: 2 }}
        classNames={{ input: 'font-bold', suffix: 'text-primary', popup: 'rounded-xl', column: 'w-20', 'column-title': 'uppercase', cell: 'h-9', footer: 'justify-end', ok: 'px-6' }}
        styles={{ popup: { zIndex: 4 }, cell: { letterSpacing: '1px' } }}
        renderExtraFooter={() => 'Jam kerja 08:00 - 17:00'}
      />
    );
    const root = part(container, 'time-picker');
    expect(root.className).toContain('w-40');
    expect(root.className).not.toMatch(/\bw-full\b/);
    expect(root.className).not.toContain('rounded-md');
    expect(root.style.marginTop).toBe('2px');
    const input = part(root, 'time-picker-input');
    expect(input).toBe(screen.getByTestId('tp-input'));
    expect(input.className).toContain('font-bold');
    expect(part(root, 'time-picker-suffix').getAttribute('class')).toContain('text-primary');
    expect(part(root, 'time-picker-clear')).not.toBeNull();

    await user.click(input);
    const popup = part(document.body, 'time-picker-popup');
    expect(popup.className).toContain('rounded-xl');
    expect(popup.className).not.toContain('rounded-md');
    expect(popup.style.zIndex).toBe('4');
    expect(popup.style.position).toBe('fixed');
    const cols = parts(popup, 'time-picker-column');
    expect(cols).toHaveLength(2);
    expect(cols[0].className).toContain('w-20');
    expect(cols[0].className).not.toContain('w-14');
    expect(part(popup, 'time-picker-column-title').className).toContain('uppercase');
    const cell = part(popup, 'time-picker-cell');
    expect(cell.className).toContain('h-9');
    expect(cell.className).not.toContain('h-7');
    expect(cell.style.letterSpacing).toBe('1px');
    expect(part(popup, 'time-picker-extra')).toHaveTextContent('Jam kerja 08:00 - 17:00');
    expect(part(popup, 'time-picker-footer').className).toContain('justify-end');
    expect(part(popup, 'time-picker-ok').className).toContain('px-6');
    expect(part(popup, 'time-picker-now')).not.toBeNull();
  });

  it('RangePicker parts and its own preset key', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ConfigProvider components={{ 'TimePicker.RangePicker': { size: 'small', classNames: { separator: 'px-2' } }, TimePicker: { variant: 'filled' } }}>
        <TimePicker.RangePicker aria-label="Jam rapat" data-testid="range" defaultValue={['09:00', '10:00']} popupClassName="rounded-xl" />
      </ConfigProvider>
    );
    const root = part(container, 'time-range-picker');
    expect(root).toBe(screen.getByTestId('range'));
    expect(root.className).toContain('h-6');
    expect(root.className).toContain('bg-black/'); // filled variant from the TimePicker preset
    expect(parts(root, 'time-range-picker-input')).toHaveLength(2);
    expect(part(root, 'time-range-picker-separator').className).toContain('px-2');
    await user.click(parts(root, 'time-range-picker-input')[0]);
    expect(part(document.body, 'time-range-picker-popup').className).toContain('rounded-xl');
  });

  it('takes a ConfigProvider preset; own props and the Form size win', () => {
    const { container } = render(
      <ConfigProvider components={{ TimePicker: { size: 'small', placeholder: 'Jam?', className: 'w-32' } }}>
        <TimePicker aria-label="A" />
        <TimePicker aria-label="B" size="large" placeholder="Own" className="w-52" />
        <Form size="large">
          <TimePicker aria-label="C" />
        </Form>
      </ConfigProvider>
    );
    const [a, b, c] = parts(container, 'time-picker');
    expect(a.className).toContain('h-6');
    expect(a.className).toContain('w-32');
    expect(part(a, 'time-picker-input')).toHaveAttribute('placeholder', 'Jam?');
    expect(b.className).toContain('h-10');
    expect(b.className).toContain('w-52');
    expect(b.className).not.toContain('w-32');
    expect(part(b, 'time-picker-input')).toHaveAttribute('placeholder', 'Own');
    expect(c.className).toContain('h-10');
  });
});

describe('InputNumber', () => {
  it('marks its parts; classNames / styles; rest reaches the input', () => {
    const { container } = render(
      <InputNumber
        aria-label="Jumlah"
        data-testid="num"
        defaultValue={3}
        prefix="#"
        addonAfter="pcs"
        className="w-40"
        style={{ marginTop: 3 }}
        classNames={{ box: 'rounded-none', input: 'font-bold', decrease: 'w-12', increase: 'text-primary', prefix: 'text-danger', 'addon-after': 'bg-primary/10' }}
        styles={{ input: { letterSpacing: '1px' } }}
      />
    );
    const root = part(container, 'input-number');
    expect(root.className).toContain('w-40');
    expect(root.className).not.toMatch(/\bw-full\b/);
    expect(root.style.marginTop).toBe('3px');
    expect(part(root, 'input-number-box').className).toContain('rounded-none');
    expect(part(root, 'input-number-box').className).not.toContain('rounded-l-md');
    const input = part(root, 'input-number-input');
    expect(input).toBe(screen.getByTestId('num'));
    expect(input.className).toContain('font-bold');
    expect(input.style.letterSpacing).toBe('1px');
    expect(part(root, 'input-number-decrease').className).toContain('w-12');
    expect(part(root, 'input-number-decrease').className).not.toContain('w-8');
    expect(part(root, 'input-number-increase').className).toContain('text-primary');
    expect(part(root, 'input-number-prefix').className).toContain('text-danger');
    expect(part(root, 'input-number-addon-after').className).toContain('bg-primary/10');
  });

  it('stacked controls part and controls={false}', () => {
    const { container, rerender } = render(<InputNumber aria-label="N" controlsLayout="stacked" classNames={{ controls: 'w-8' }} />);
    expect(part(container, 'input-number-controls').className).toContain('w-8');
    expect(parts(container, 'input-number-increase')).toHaveLength(1);
    rerender(<InputNumber aria-label="N" controls={false} />);
    expect(part(container, 'input-number-increase')).toBeNull();
    expect(part(container, 'input-number-controls')).toBeNull();
  });

  it('formatter shows the formatted text while not typing; parser reads it back', () => {
    const onChange = vi.fn();
    render(
      <InputNumber
        aria-label="N"
        defaultValue={1250000}
        controls={false}
        formatter={(t) => t.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}
        parser={(t) => t.replace(/\./g, '')}
        onChange={onChange}
      />
    );
    const input = screen.getByRole('spinbutton');
    expect(input).toHaveValue('1.250.000');
    fireEvent.focus(input);
    expect(input).toHaveValue('1250000');
    fireEvent.change(input, { target: { value: '2.000' } });
    expect(onChange).toHaveBeenLastCalledWith(2000);
    fireEvent.blur(input);
    expect(input).toHaveValue('2.000');
  });

  it('takes a ConfigProvider preset; own props win', () => {
    const { container } = render(
      <ConfigProvider components={{ InputNumber: { size: 'small', controls: false, classNames: { input: 'italic' } } }}>
        <InputNumber aria-label="A" />
        <InputNumber aria-label="B" size="large" controls classNames={{ input: 'not-italic' }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'input-number');
    expect(part(a, 'input-number-box').className).toContain('h-6');
    expect(part(a, 'input-number-increase')).toBeNull();
    expect(part(a, 'input-number-input').className).toContain('italic');
    expect(part(b, 'input-number-box').className).toContain('h-10');
    expect(part(b, 'input-number-increase')).not.toBeNull();
    expect(part(b, 'input-number-input').className).toContain('not-italic');
  });
});

describe('CurrencyInput', () => {
  it('passes classNames / styles to the Input parts and takes its own preset', () => {
    const { container } = render(
      <ConfigProvider components={{ CurrencyInput: { size: 'small', classNames: { prefix: 'text-primary' } } }}>
        <CurrencyInput aria-label="Harga" defaultValue={1250000} className="w-48" classNames={{ input: 'text-right' }} styles={{ input: { fontWeight: 600 } }} />
        <CurrencyInput aria-label="Harga 2" size="large" />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'input');
    expect(a.className).toContain('w-48');
    expect(a.className).toContain('h-6');
    expect(part(a, 'input-prefix').className).toContain('text-primary');
    expect(part(a, 'input-prefix')).toHaveTextContent('Rp');
    const input = part(a, 'input-input');
    expect(input.className).toContain('text-right');
    expect(input.style.fontWeight).toBe('600');
    expect(input).toHaveValue('1.250.000');
    expect(b.className).toContain('h-10');
  });
});

describe('TagInput', () => {
  it('marks its parts; classNames / styles; className overrides the width and corners', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <TagInput
        aria-label="Email"
        data-testid="tags"
        defaultValue={['a@alfa.co.id']}
        prefix="@"
        className="w-80 rounded-none"
        classNames={{ box: 'py-1', tag: 'bg-primary/10', remove: 'text-danger', input: 'text-xs', error: 'font-bold' }}
        styles={{ tag: { letterSpacing: '1px' } }}
        validate={(t) => t.includes('@') || 'Bukan email'}
      />
    );
    const root = part(container, 'tag-input');
    expect(root).toBe(screen.getByTestId('tags'));
    expect(root.className).toContain('w-80');
    expect(root.className).not.toMatch(/\bw-full\b/);
    const box = part(root, 'tag-input-box');
    expect(box.className).toContain('py-1');
    expect(box.className).not.toContain('py-0.5');
    expect(box.className).not.toContain('rounded-md');
    expect(part(root, 'tag-input-prefix')).toHaveTextContent('@');
    const tag = part(root, 'tag-input-tag');
    expect(tag.className).toContain('bg-primary/10');
    expect(tag.style.letterSpacing).toBe('1px');
    expect(part(root, 'tag-input-remove').className).toContain('text-danger');
    const input = part(root, 'tag-input-input');
    expect(input.className).toContain('text-xs');
    await user.type(input, 'salah{Enter}');
    expect(part(root, 'tag-input-error')).toHaveTextContent('Bukan email');
    expect(part(root, 'tag-input-error').className).toContain('font-bold');
  });

  it('tagRender draws the chips; onClose removes one', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <TagInput
        aria-label="Barang"
        defaultValue={['Toner printer', 'Helm safety']}
        onChange={onChange}
        tagRender={({ value, index, closable, onClose }) => (
          <button type="button" onClick={onClose} disabled={!closable}>
            {index + 1}:{value}
          </button>
        )}
      />
    );
    await user.click(screen.getByText('1:Toner printer'));
    expect(onChange).toHaveBeenLastCalledWith(['Helm safety']);
  });

  it('takes a ConfigProvider preset; own props win', () => {
    const { container } = render(
      <ConfigProvider components={{ TagInput: { size: 'small', placeholder: 'Ketik', classNames: { input: 'italic' } } }}>
        <TagInput aria-label="A" />
        <TagInput aria-label="B" size="large" placeholder="Own" />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'tag-input');
    expect(part(a, 'tag-input-box').className).toContain('min-h-6');
    expect(part(a, 'tag-input-input')).toHaveAttribute('placeholder', 'Ketik');
    expect(part(a, 'tag-input-input').className).toContain('italic');
    expect(part(b, 'tag-input-box').className).toContain('min-h-10');
    expect(part(b, 'tag-input-input')).toHaveAttribute('placeholder', 'Own');
  });
});

describe('InputOTP', () => {
  it('marks root, cells and separators; separator as a node or a function', () => {
    const { container, rerender } = render(
      <InputOTP
        length={4}
        aria-label="Kode"
        data-testid="otp"
        separator="-"
        className="gap-4"
        style={{ marginTop: 1 }}
        classNames={{ cell: 'size-14', separator: 'text-primary' }}
        styles={{ cell: { fontSize: 20 } }}
      />
    );
    const root = part(container, 'input-otp');
    expect(root).toBe(screen.getByTestId('otp'));
    expect(root.className).toContain('gap-4');
    expect(root.className).not.toContain('gap-2');
    expect(root.style.marginTop).toBe('1px');
    const cells = parts(root, 'input-otp-cell');
    expect(cells).toHaveLength(4);
    expect(cells[0].className).toContain('size-14');
    expect(cells[0].className).not.toContain('size-10');
    expect(cells[0].style.fontSize).toBe('20px');
    expect(parts(root, 'input-otp-separator')).toHaveLength(3);
    expect(part(root, 'input-otp-separator').className).toContain('text-primary');

    rerender(<InputOTP length={6} aria-label="Kode" separator={(i) => (i === 2 ? '/' : null)} />);
    expect(parts(container, 'input-otp-separator').map((s) => s.textContent)).toEqual(['/']);
  });

  it('mask hides the characters; a ConfigProvider preset applies, own props win', () => {
    const { container } = render(
      <ConfigProvider components={{ InputOTP: { size: 'small', length: 4, mask: true } }}>
        <InputOTP aria-label="A" defaultValue="12" />
        <InputOTP aria-label="B" size="large" length={6} mask={false} defaultValue="12" />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'input-otp');
    const ac = parts(a, 'input-otp-cell');
    expect(ac).toHaveLength(4);
    expect(ac[0].className).toContain('size-8');
    expect(ac[0]).toHaveValue('•');
    const bc = parts(b, 'input-otp-cell');
    expect(bc).toHaveLength(6);
    expect(bc[0].className).toContain('size-12');
    expect(bc[0]).toHaveValue('1');
  });
});

describe('ColorPicker', () => {
  it('marks the trigger and panel parts; classNames / styles; popup class via the panel', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ColorPicker
        defaultValue="#0d6efd"
        showText
        allowClear
        data-testid="cp"
        className="h-10 rounded-none"
        style={{ marginTop: 5 }}
        presets={[{ label: 'Status', colors: ['#198754', '#dc3545'] }]}
        classNames={{ swatch: 'size-6', text: 'font-sans', popup: 'rounded-none', panel: 'w-72', area: 'h-40', 'preset-title': 'uppercase', preset: 'p-1', clear: 'text-danger' }}
        styles={{ popup: { zIndex: 3000 }, panel: { padding: 20 } }}
      />
    );
    const root = part(container, 'color-picker');
    expect(root).toBe(screen.getByTestId('cp'));
    expect(root.className).toContain('h-10');
    expect(root.className).not.toContain('h-8');
    expect(root.className).not.toContain('rounded-md');
    expect(root.style.marginTop).toBe('5px');
    expect(part(root, 'color-picker-swatch').className).toContain('size-6');
    expect(part(root, 'color-picker-text')).toHaveTextContent('#0d6efd');
    expect(part(root, 'color-picker-text').className).toContain('font-sans');

    await user.click(root);
    const panel = part(document.body, 'color-picker-panel');
    expect(panel.className).toContain('w-72');
    expect(panel.className).not.toContain('w-64');
    expect(panel.style.padding).toBe('20px');
    const popup = panel.closest('[data-popup]');
    expect(popup.className).toContain('rounded-none');
    expect(popup.className).not.toContain('rounded-lg');
    expect(popup.style.zIndex).toBe('3000');
    expect(part(panel, 'color-picker-area').className).toContain('h-40');
    expect(parts(panel, 'color-picker-track')).toHaveLength(2);
    expect(part(panel, 'color-picker-preview')).not.toBeNull();
    expect(part(panel, 'color-picker-format')).not.toBeNull();
    expect(part(panel, 'color-picker-inputs')).not.toBeNull();
    expect(part(panel, 'color-picker-presets')).not.toBeNull();
    expect(part(panel, 'color-picker-preset-title').className).toContain('uppercase');
    expect(parts(panel, 'color-picker-preset')).toHaveLength(2);
    expect(part(panel, 'color-picker-preset').className).toContain('p-1');
    expect(part(panel, 'color-picker-clear').className).toContain('text-danger');
  });

  it('panelRender wraps the panel; a ConfigProvider preset applies, own props win', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ConfigProvider components={{ ColorPicker: { size: 'small', showText: true, className: 'w-40' } }}>
        <ColorPicker defaultValue="#198754" aria-label="A" />
        <ColorPicker
          defaultValue="#198754"
          aria-label="B"
          size="large"
          showText={false}
          className="w-24"
          panelRender={(panel) => (
            <div>
              {panel}
              <p>Warna label status</p>
            </div>
          )}
        />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'color-picker');
    expect(a.className).toContain('h-6');
    expect(a.className).toContain('w-40');
    expect(part(a, 'color-picker-text')).not.toBeNull();
    expect(b.className).toContain('h-10');
    expect(b.className).toContain('w-24');
    expect(b.className).not.toContain('w-40');
    expect(part(b, 'color-picker-text')).toBeNull();
    await user.click(b);
    expect(screen.getByText('Warna label status')).toBeInTheDocument();
    expect(part(document.body, 'color-picker-panel')).not.toBeNull();
  });
});
