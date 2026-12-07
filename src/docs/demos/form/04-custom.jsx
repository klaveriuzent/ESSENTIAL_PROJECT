/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: Form.Item punya bagian root, label-col, label, required, optional, wrapper, control, help, dan extra yang bisa diatur lewat classNames / styles. itemClassNames di Form berlaku untuk semua Form.Item di dalamnya. labelWidth memberi lebar label tetap di layout horizontal. requiredMark="optional" menandai field yang tidak wajib, atau berikan fungsi untuk menggambar labelnya sendiri.
 * description.en: Form.Item has root, label-col, label, required, optional, wrapper, control, help, and extra parts you can style with classNames / styles. itemClassNames on Form applies to every Form.Item inside. labelWidth gives the label a fixed width in the horizontal layout. requiredMark="optional" marks fields that are not required, or pass a function to draw the label yourself.
 * control: requiredMark = default* | optional | custom
 */
import { Button, Form, Input, Tag } from '@/components';

const MARKS = {
  default: true,
  optional: 'optional',
  custom: (label, { required }) => (
    <span className="inline-flex items-center gap-1.5">
      {label}
      {required && <Tag color="error">Required</Tag>}
    </span>
  ),
};

export default function Demo({ requiredMark = 'default' }) {
  return (
    <Form
      layout="horizontal"
      labelWidth={140}
      requiredMark={MARKS[requiredMark]}
      itemClassNames={{ label: 'text-ink/70 dark:text-ink-dark/70', extra: 'text-xs' }}
      className="max-w-xl rounded-md border border-line p-4 dark:border-line-dark"
      initialValues={{ vendor: 'PT Alfa Jaya' }}
    >
      <Form.Item name="vendor" label="Vendor" rules={[{ required: true }]}>
        <Input />
      </Form.Item>
      <Form.Item name="item" label="Item" rules={[{ required: true }]} extra="e.g. office chairs, safety helmets">
        <Input placeholder="Item name" />
      </Form.Item>
      <Form.Item
        name="note"
        label="Note"
        classNames={{ label: 'italic', control: 'rounded-md bg-page p-1 dark:bg-page-dark' }}
        help="Shown to the approver"
        styles={{ help: { fontStyle: 'italic' } }}
      >
        <Input.TextArea rows={2} />
      </Form.Item>
      <Form.Item className="mb-0">
        <Button type="primary" htmlType="submit">
          Save
        </Button>
      </Form.Item>
    </Form>
  );
}
