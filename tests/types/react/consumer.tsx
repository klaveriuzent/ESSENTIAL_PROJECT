// Strict app code against the published React types (tests/react/types.test.js builds types/ and compiles this).
import { Button, ConfigProvider, Form, Input, Select, Table } from '@klaveriuzent/essential-ui';
import type { ButtonProps, FormInstance, InputTextAreaProps, SelectProps, TableColumn, TableProps, TextAreaProps } from '@klaveriuzent/essential-ui';

interface Po {
  id: string;
  vendor: string;
  total: number;
}

// a Table typed with the app's row: dataIndex and render see Po
const columns: TableColumn<Po>[] = [
  { title: 'PO', dataIndex: 'id' },
  { title: 'Total', dataIndex: 'total', render: (_value: unknown, row: Po) => row.total.toFixed(0) },
];
const tableProps: TableProps<Po> = { rowKey: 'id', columns, dataSource: [{ id: 'PO-1', vendor: 'CV Maju', total: 10 }] };
export const table = <Table<Po> {...tableProps} onRow={(row: Po) => ({ onClick: () => row.id })} />;

// Form values typed by the app
interface Vendor {
  name: string;
  email: string;
}
export function VendorForm({ form }: { form: FormInstance<Vendor> }) {
  const name: string = form.getFieldsValue().name;
  return (
    <Form<Vendor> form={form} layout="vertical" onFinish={(v: Vendor) => v.email} initialValues={{ name }}>
      <Form.Item name="email" label="Email" rules={[{ required: true }, { type: 'email' }]}>
        <Input allowClear onChange={(e) => e.target.value.trim()} />
      </Form.Item>
      <Form.Item name="note" label="Note">
        <Input.TextArea autoSize={{ minRows: 2, maxRows: 6 }} />
      </Form.Item>
    </Form>
  );
}

// Select with the app's own option shape
interface CostCenter {
  value: string;
  label: string;
  owner: string;
}
const selectProps: SelectProps<CostCenter> = { options: [{ value: 'CC1', label: 'Finance', owner: 'Rina' }] };
export const select = <Select<CostCenter> {...selectProps} optionRender={(o: CostCenter) => o.owner} />;

// buttons, presets
const ok: ButtonProps = { type: 'primary', htmlType: 'submit', icon: null, onClick: (e) => e.currentTarget.blur() };
export const app = (
  <ConfigProvider components={{ Button: { shape: 'round' }, Input: { allowClear: true } }}>
    <Button {...ok}>Save</Button>
  </ConfigProvider>
);

// the earlier name still works
export const same: TextAreaProps = {} satisfies InputTextAreaProps;

// mistakes are type errors
// @ts-expect-error: not a Button type
export const wrongType = <Button type="big" />;
// @ts-expect-error: render gets a Po, not a string
export const wrongRow: TableColumn<Po> = { render: (_v: unknown, row: string) => row };
// @ts-expect-error: unknown preset prop
export const wrongPreset = <ConfigProvider components={{ Button: { sizee: 'small' } }} />;

// locale packs and theme helpers
import { enUS, idID, themeVars, useConfig } from '@klaveriuzent/essential-ui';
export const texts = <ConfigProvider locale={idID} theme={{ primary: '#0d6efd' }} />;
export const english: string = enUS.Table.emptyText;
export const vars = themeVars({ primary: '#0d6efd' });
export function useSize() {
  return useConfig().componentSize;
}
