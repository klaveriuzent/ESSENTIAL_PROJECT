/**
 * title: Turun baris dan kotak lain
 * title.en: Wrapping and other elements
 * description: wrap membuat item turun baris bila tidak muat; gap boleh angka px atau panjang CSS apa pun. component mengganti elemen yang dirender, mis. "ul" untuk daftar. flex mengatur nilai flex kotak itu sendiri di dalam Flex lain.
 * description.en: wrap moves items to the next line when they do not fit; gap can be a number of px or any CSS length. component changes the rendered element, e.g. "ul" for a list. flex sets the flex value of the box itself inside another Flex.
 */
import { Card, Flex, Tag } from '@/components';

const tags = ['ATK', 'Sparepart', 'Bahan bakar', 'Pupuk', 'Alat ukur', 'Seragam', 'Bahan kimia', 'Komputer', 'Furnitur', 'Jasa servis'];

export default function Demo() {
  return (
    <Flex vertical gap="large">
      <Flex component="ul" wrap gap={8} className="m-0 list-none p-0">
        {tags.map((t) => (
          <li key={t}>
            <Tag>{t}</Tag>
          </li>
        ))}
      </Flex>
      <Flex gap="middle" wrap>
        <Card size="small" title="Anggaran" className="min-w-48" style={{ flex: 2 }}>
          Rp 1.250.000.000
        </Card>
        <Flex vertical gap="middle" flex={1} className="min-w-40">
          <Card size="small" title="Terpakai">68%</Card>
          <Card size="small" title="Sisa">Rp 400.000.000</Card>
        </Flex>
      </Flex>
    </Flex>
  );
}
