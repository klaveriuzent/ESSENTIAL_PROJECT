import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Form from '@/components/Form/Form.tsx';
import Input from '@/components/Input/Input.tsx';
import Switch from '@/components/Switch/Switch.tsx';
import Checkbox from '@/components/Checkbox/Checkbox.tsx';

/** Renders a form and hands the useForm() instance back to the test. */
function renderWithForm(children, props = {}) {
  let form;
  function Harness() {
    [form] = Form.useForm();
    return (
      <Form form={form} {...props}>
        {children}
        <button type="submit">Simpan</button>
        <button type="reset">Ulang</button>
      </Form>
    );
  }
  const utils = render(<Harness />);
  return { ...utils, form: () => form };
}

describe('Form.Item labels', () => {
  it('label htmlFor points at the control id "<form name>_<field>"', () => {
    render(
      <Form name="pr">
        <Form.Item name="title" label="Judul PR">
          <Input />
        </Form.Item>
      </Form>
    );
    const input = screen.getByLabelText('Judul PR');
    expect(input.id).toBe('pr_title');
    expect(document.getElementById('pr_title-label')).toHaveAttribute('for', 'pr_title');
  });

  it('two unnamed forms with the same field get different ids', () => {
    render(
      <>
        <Form>
          <Form.Item name="email" label="Email A">
            <Input />
          </Form.Item>
        </Form>
        <Form>
          <Form.Item name="email" label="Email B">
            <Input />
          </Form.Item>
        </Form>
      </>
    );
    expect(screen.getByLabelText('Email A').id).not.toBe(screen.getByLabelText('Email B').id);
  });

  it('required rule shows the * mark (hidden from screen readers); requiredMark={false} hides it', () => {
    const { unmount } = render(
      <Form>
        <Form.Item name="title" label="Judul" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
      </Form>
    );
    const star = screen.getByText('*');
    expect(star).toHaveAttribute('aria-hidden', 'true');
    // the star does not leak into the accessible name
    expect(screen.getByRole('textbox', { name: 'Judul' })).toBeInTheDocument();
    unmount();
    render(
      <Form requiredMark={false}>
        <Form.Item name="title" label="Judul" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
      </Form>
    );
    expect(screen.queryByText('*')).toBeNull();
  });

  it('Switch inside Form.Item is named by the label', () => {
    render(
      <Form>
        <Form.Item name="urgent" label="Mendesak" valuePropName="checked">
          <Switch />
        </Form.Item>
      </Form>
    );
    expect(screen.getByRole('switch', { name: 'Mendesak' })).toBeInTheDocument();
  });
});

describe('Form validation', () => {
  it('submitting an empty required field shows the message and calls onFinishFailed', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    const onFinishFailed = vi.fn();
    renderWithForm(
      <Form.Item name="title" label="Judul" rules={[{ required: true }]}>
        <Input />
      </Form.Item>,
      { onFinish, onFinishFailed }
    );
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Judul is required');
    expect(onFinish).not.toHaveBeenCalled();
    expect(onFinishFailed).toHaveBeenCalledWith({ values: {}, errorFields: [{ name: 'title', errors: ['Judul is required'] }] });
    expect(screen.getByRole('textbox', { name: 'Judul' })).toHaveAttribute('aria-invalid', 'true');
  });

  it('typing a valid value clears the error, and submit passes the values to onFinish', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    renderWithForm(
      <Form.Item name="title" label="Judul" rules={[{ required: true, message: 'Isi judul PR' }]}>
        <Input />
      </Form.Item>,
      { onFinish }
    );
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Isi judul PR');
    await user.type(screen.getByRole('textbox', { name: 'Judul' }), 'Laptop staf');
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await waitFor(() => expect(onFinish).toHaveBeenCalledWith({ title: 'Laptop staf' }));
  });

  it('validates while typing: email type and min length', async () => {
    const user = userEvent.setup();
    renderWithForm(
      <>
        <Form.Item name="email" label="Email" rules={[{ type: 'email' }]}>
          <Input />
        </Form.Item>
        <Form.Item name="code" label="Kode" rules={[{ min: 4 }]}>
          <Input />
        </Form.Item>
      </>
    );
    await user.type(screen.getByRole('textbox', { name: 'Email' }), 'pengadaan@');
    expect(await screen.findByText('Email is not a valid email')).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: 'Email' }), 'alfa.co.id');
    await waitFor(() => expect(screen.queryByText('Email is not a valid email')).toBeNull());

    await user.type(screen.getByRole('textbox', { name: 'Kode' }), 'AB');
    expect(await screen.findByText('Kode must be at least 4 characters')).toBeInTheDocument();
  });

  it('a custom validator rejecting shows its message', async () => {
    const user = userEvent.setup();
    const budget = {
      validator: (_, v) => (Number(v) > 1000 ? Promise.reject(new Error('Melebihi anggaran')) : Promise.resolve()),
    };
    renderWithForm(
      <Form.Item name="amount" label="Nilai" rules={[budget]}>
        <Input />
      </Form.Item>
    );
    await user.type(screen.getByRole('textbox', { name: 'Nilai' }), '5000');
    expect(await screen.findByRole('alert')).toHaveTextContent('Melebihi anggaran');
  });

  it('the help prop replaces error messages; validateStatus forces a status', () => {
    render(
      <Form>
        <Form.Item name="note" label="Catatan" help="Maksimal 200 karakter" validateStatus="warning">
          <Input />
        </Form.Item>
      </Form>
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Maksimal 200 karakter');
  });
});

describe('Form instance (useForm)', () => {
  it('initialValues fill the fields; getFieldsValue returns them', () => {
    const { form } = renderWithForm(
      <>
        <Form.Item name="title" label="Judul">
          <Input />
        </Form.Item>
        <Form.Item name="urgent" label="Mendesak" valuePropName="checked">
          <Switch />
        </Form.Item>
      </>,
      { initialValues: { title: 'Kertas A4', urgent: true } }
    );
    expect(screen.getByRole('textbox', { name: 'Judul' })).toHaveValue('Kertas A4');
    expect(screen.getByRole('switch', { name: 'Mendesak' })).toHaveAttribute('aria-checked', 'true');
    expect(form().getFieldsValue()).toEqual({ title: 'Kertas A4', urgent: true });
  });

  it('setFieldsValue updates the controls; user edits update getFieldsValue', async () => {
    const user = userEvent.setup();
    const { form } = renderWithForm(
      <>
        <Form.Item name="title" label="Judul">
          <Input />
        </Form.Item>
        <Form.Item name="urgent" label="Mendesak" valuePropName="checked">
          <Switch />
        </Form.Item>
        <Form.Item name="agree" valuePropName="checked">
          <Checkbox>Setuju</Checkbox>
        </Form.Item>
      </>
    );
    act(() => form().setFieldsValue({ title: 'Tinta printer', urgent: true }));
    expect(screen.getByRole('textbox', { name: 'Judul' })).toHaveValue('Tinta printer');
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');

    await user.click(screen.getByRole('switch'));
    await user.click(screen.getByRole('checkbox', { name: 'Setuju' }));
    await user.clear(screen.getByRole('textbox', { name: 'Judul' }));
    await user.type(screen.getByRole('textbox', { name: 'Judul' }), 'Toner');
    expect(form().getFieldsValue()).toEqual({ title: 'Toner', urgent: false, agree: true });
  });

  it('onValuesChange reports the changed field and all values', async () => {
    const user = userEvent.setup();
    const onValuesChange = vi.fn();
    renderWithForm(
      <Form.Item name="qty" label="Jumlah">
        <Input />
      </Form.Item>,
      { onValuesChange, initialValues: { vendor: 'alfa' } }
    );
    await user.type(screen.getByRole('textbox', { name: 'Jumlah' }), '5');
    expect(onValuesChange).toHaveBeenLastCalledWith({ qty: '5' }, { vendor: 'alfa', qty: '5' });
  });

  it('validateFields rejects with errorFields and shows the messages', async () => {
    const { form } = renderWithForm(
      <>
        <Form.Item name="title" label="Judul" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item name="note" label="Catatan">
          <Input />
        </Form.Item>
      </>
    );
    let error;
    await act(async () => {
      error = await form()
        .validateFields()
        .catch((e) => e);
    });
    expect(error.errorFields).toEqual([{ name: 'title', errors: ['Judul is required'] }]);
    expect(screen.getByRole('alert')).toHaveTextContent('Judul is required');
  });

  it('reset restores the initial values and clears errors', async () => {
    const user = userEvent.setup();
    const { form } = renderWithForm(
      <Form.Item name="title" label="Judul" rules={[{ required: true }]}>
        <Input />
      </Form.Item>,
      { initialValues: { title: 'Awal' } }
    );
    const input = screen.getByRole('textbox', { name: 'Judul' });
    await user.clear(input);
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ulang' }));
    expect(input).toHaveValue('Awal');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(form().getFieldsValue()).toEqual({ title: 'Awal' });
  });

  it('a disabled Form disables its fields', () => {
    render(
      <Form disabled>
        <Form.Item name="title" label="Judul">
          <Input />
        </Form.Item>
        <Form.Item name="urgent" label="Mendesak" valuePropName="checked">
          <Switch />
        </Form.Item>
      </Form>
    );
    expect(screen.getByRole('textbox', { name: 'Judul' })).toBeDisabled();
    expect(screen.getByRole('switch', { name: 'Mendesak' })).toBeDisabled();
  });
});
