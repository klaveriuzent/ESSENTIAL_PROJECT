/**
 * title: Dengan daftar sendiri
 * title.en: With a list of your own
 * description: SelectionBar bisa dipakai dengan daftar apa pun: berikan count, total, onSelectAll, onClear, dan actions. Bilah hanya tampil selama count lebih dari 0. Dengan placement="bottom" bilah melayang di bawah layar, cocok untuk daftar panjang yang digulir.
 * description.en: SelectionBar works with any list: give it count, total, onSelectAll, onClear and actions. The bar only shows while count is above 0. With placement="bottom" it floats at the bottom of the screen, good for long lists that scroll.
 * control: placement = top* | bottom
 */
import { useState } from 'react';
import { Checkbox, List, SelectionBar, message } from '@/components';

const docs = ['Invoice INV-0912 · CV Sinar Abadi', 'Invoice INV-0913 · PT Teknik Nusantara', 'Invoice INV-0914 · CV Mitra Sejahtera', 'Invoice INV-0915 · PT Karya Utama', 'Invoice INV-0916 · CV Lestari Jaya'];

export default function Demo({ placement = 'top' }) {
  const [picked, setPicked] = useState(['Invoice INV-0913 · PT Teknik Nusantara']);
  const toggle = (d) => setPicked((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]));
  return (
    <div>
      <SelectionBar
        placement={placement}
        count={picked.length}
        total={docs.length}
        onSelectAll={() => setPicked(docs)}
        onClear={() => setPicked([])}
        actions={[
          { key: 'pay', label: 'Jadwalkan bayar', type: placement === 'top' ? 'primary' : undefined, onClick: () => message.success(`${picked.length} invoice dijadwalkan`) },
          { key: 'hold', label: 'Tahan', onClick: () => message.info('Ditahan') },
        ]}
        locale={{ selected: (n) => `${n} invoice dipilih`, selectedOf: (n, t) => `${n} dari ${t} invoice dipilih`, selectAll: (t) => `Pilih semua ${t}`, clear: 'Batal' }}
      />
      <List
        bordered
        size="small"
        dataSource={docs}
        rowKey={(d) => d}
        renderItem={(d) => (
          <List.Item>
            <Checkbox checked={picked.includes(d)} onChange={() => toggle(d)}>
              {d}
            </Checkbox>
          </List.Item>
        )}
      />
    </div>
  );
}
