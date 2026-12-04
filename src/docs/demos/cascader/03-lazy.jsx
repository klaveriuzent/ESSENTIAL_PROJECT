/**
 * title: Muat bertahap & di dalam Form
 * title.en: Lazy loading & inside a Form
 * description: Untuk data besar, tiap tingkat bisa dimuat saat dibuka: beri isLeaf: false pada opsi yang punya anak, lalu loadData(selectedOptions) mengambil anaknya dan menambahkannya ke options; selama menunggu, opsi itu menampilkan ikon putar. Di dalam Form.Item, Cascader menerima value dan onChange dari form, sehingga aturan required berlaku.
 * description.en: For large data each level can load when opened: give options with children isLeaf: false, then loadData(selectedOptions) fetches the children and adds them to options; while waiting, that option shows a spinner. Inside Form.Item, Cascader takes value and onChange from the form, so a required rule works.
 */
import { useState } from 'react';
import { Button, Cascader, Form } from '@/components';

const PROVINCES = [
  { value: 'SU', label: 'Sumatera Utara', isLeaf: false },
  { value: 'RI', label: 'Riau', isLeaf: false },
  { value: 'KB', label: 'Kalimantan Barat', isLeaf: false },
];

const CITIES = {
  SU: ['Medan', 'Binjai', 'Pematangsiantar'],
  RI: ['Pekanbaru', 'Dumai'],
  KB: ['Pontianak', 'Singkawang', 'Ketapang'],
};

/** Adds children to the option with `value`, wherever it is in the tree. */
const withChildren = (list, value, children) =>
  list.map((o) => (o.value === value ? { ...o, children } : o.children ? { ...o, children: withChildren(o.children, value, children) } : o));

export default function Demo() {
  const [options, setOptions] = useState(PROVINCES);
  const [result, setResult] = useState(null);
  const [form] = Form.useForm();

  // pretend server call: the cities of a province arrive after 0.8 s
  const loadData = (selected) => {
    const target = selected.at(-1);
    setTimeout(() => {
      setOptions((prev) => withChildren(prev, target.value, CITIES[target.value].map((c) => ({ value: c, label: c }))));
    }, 800);
  };

  return (
    <div className="mx-auto max-w-md">
      <Form form={form} layout="vertical" onFinish={setResult}>
        <Form.Item name="area" label="Area pengiriman vendor" rules={[{ required: true, message: 'Pilih provinsi dan kota' }]}>
          <Cascader options={options} loadData={loadData} placeholder="Provinsi / kota" />
        </Form.Item>
        <Button type="primary" htmlType="submit">
          Simpan
        </Button>
      </Form>
      {result && <pre className="mt-4 text-xs text-ink/70 dark:text-ink-dark/70">{JSON.stringify(result)}</pre>}
    </div>
  );
}
