/**
 * title: Jarak antar elemen
 * title.en: Spacing between elements
 * description: Space memberi jarak yang sama antar elemen tanpa menulis margin sendiri. size bisa small, middle, large, atau angka px; direction="vertical" menyusun ke bawah; wrap membuat elemen turun baris; split menaruh pemisah di antara elemen.
 * description.en: Space puts the same gap between elements without writing margins yourself. size can be small, middle, large, or a number in px; direction="vertical" stacks them; wrap lets them wrap to the next line; split puts a separator between them.
 */
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button, Card, Radio, Space } from '@/components';

const Divider = () => <span className="h-4 w-px bg-line dark:bg-line-dark" />;

export default function Demo() {
  const [size, setSize] = useState('small');

  return (
    <Space direction="vertical" size="large" className="w-full">
      <Radio.Group
        options={['small', 'middle', 'large']}
        value={size}
        onChange={(e) => setSize(e.target.value)}
        optionType="button"
      />
      <Space size={size}>
        <Button type="primary" icon={<Plus />}>New PR</Button>
        <Button>Export</Button>
        <Button type="dashed">Import</Button>
        <Button type="link">Help</Button>
      </Space>

      <Space direction="vertical" className="w-full">
        <Card size="small" title="Vendor">PT Sinar Jaya</Card>
        <Card size="small" title="Delivery">Plant A, 12 Feb 2026</Card>
      </Space>

      <Space size={[8, 12]} wrap>
        {Array.from({ length: 14 }, (_, i) => (
          <Button key={i}>Item {i + 1}</Button>
        ))}
      </Space>

      <Space split={<Divider />}>
        <Button type="link">Edit</Button>
        <Button type="link">Duplicate</Button>
        <Button type="link" danger>Delete</Button>
      </Space>
    </Space>
  );
}
