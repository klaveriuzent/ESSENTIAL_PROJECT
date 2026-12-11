/**
 * title: Susunan dasar
 * title.en: Basic layout
 * description: Flex menyusun anaknya dalam satu baris (atau kolom dengan vertical) dengan jarak gap: small, middle, large, atau angka px. justify dan align memakai nilai CSS biasa (flex-start, center, space-between, ...). Pola umum: judul di kiri dan tombol aksi di kanan.
 * description.en: Flex lays its children out in a row (or a column with vertical) with a gap: small, middle, large, or a number of px. justify and align take the usual CSS values (flex-start, center, space-between, ...). A common pattern: a title on the left and action buttons on the right.
 * control: justify = flex-start | center | flex-end | space-between* | space-around
 * control: vertical = boolean
 */
import { Button, Flex, PlusIcon, Tag } from '@/components';

export default function Demo({ justify = 'space-between', vertical = false }) {
  return (
    <div className="space-y-6">
      <Flex justify="space-between" align="center" gap="middle" wrap>
        <Flex align="center" gap="small">
          <h3 className="m-0 text-base font-semibold">Purchase Request</h3>
          <Tag color="processing">12 menunggu</Tag>
        </Flex>
        <Flex gap="small">
          <Button>Ekspor</Button>
          <Button type="primary" icon={<PlusIcon />}>
            PR baru
          </Button>
        </Flex>
      </Flex>

      <Flex justify={justify} vertical={vertical} gap="small" className="rounded-md border border-dashed border-line p-3 dark:border-line-dark">
        {['Gudang', 'Pembelian', 'Keuangan'].map((step) => (
          <div key={step} className="rounded bg-primary/10 px-3 py-2 text-sm text-primary-strong dark:text-primary-light">
            {step}
          </div>
        ))}
      </Flex>
    </div>
  );
}
