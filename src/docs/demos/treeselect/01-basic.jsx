/**
 * title: Dasar
 * title.en: Basic
 * description: Field dengan pohon di dalam dropdown-nya; nilainya key node yang dipilih. showSearch untuk mengetik dan menyaring pohon, allowClear untuk mengosongkan, treeDefaultExpandAll membuka semua cabang. Di dalam Form.Item ia bekerja seperti field lain, termasuk validasi.
 * description.en: A field with a tree in its dropdown; the value is the chosen node's key. showSearch to type and filter the tree, allowClear to empty it, treeDefaultExpandAll opens every branch. Inside Form.Item it works like any other field, validation included.
 * control: size = small | middle* | large
 */
import { useState } from 'react';
import { Button, Form, TreeSelect } from '@/components';
import { COST_CENTERS } from '../tree/_data.jsx';

export default function Demo({ size = 'middle' }) {
  const [costCenter, setCostCenter] = useState('CC-101-20');
  const [result, setResult] = useState(null);

  return (
    <div className="mx-auto grid max-w-md gap-6">
      <div className="grid gap-1.5">
        <span className="text-sm font-medium">Cost center</span>
        <TreeSelect
          size={size}
          treeData={COST_CENTERS}
          value={costCenter}
          onChange={setCostCenter}
          showSearch
          allowClear
          treeDefaultExpandAll
          placeholder="Pilih cost center"
          aria-label="Cost center"
        />
        <span className="text-xs text-ink/50 dark:text-ink-dark/50">value: {JSON.stringify(costCenter)}</span>
      </div>

      <Form layout="vertical" size={size} onFinish={setResult}>
        <Form.Item name="unit" label="Unit peminta" rules={[{ required: true, message: 'Pilih unit peminta' }]}>
          <TreeSelect treeData={COST_CENTERS} treeLine placeholder="Pilih unit" treeDefaultExpandedKeys={['1000']} />
        </Form.Item>
        <Button type="primary" htmlType="submit">
          Simpan
        </Button>
        {result && <pre className="mt-3 text-xs text-ink/70 dark:text-ink-dark/70">{JSON.stringify(result)}</pre>}
      </Form>
    </div>
  );
}
