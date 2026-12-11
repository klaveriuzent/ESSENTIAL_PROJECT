/**
 * title: Menempel di atas
 * title.en: Stick to the top
 * description: Affix menahan isinya di atas area gulir begitu isi itu akan tergulir keluar; offsetTop memberi jarak dari tepi atas. target memilih area gulirnya (di sini kotak bergulir, bawaan window). onChange memberi tahu saat mulai dan berhenti menempel, mis. untuk menambah bayangan.
 * description.en: Affix holds its content at the top of the scroll area as soon as it would scroll out; offsetTop leaves a gap from the top edge. target picks the scroll area (here a scrolling box, window by default). onChange tells when it starts and stops sticking, e.g. to add a shadow.
 */
import { useRef, useState } from 'react';
import { Affix, Button, Flex, Typography } from '@/components';

export default function Demo() {
  const box = useRef(null);
  const [stuck, setStuck] = useState(false);
  return (
    <div ref={box} className="h-72 overflow-auto rounded-md border border-line p-4 dark:border-line-dark" tabIndex={0} aria-label="Contoh area gulir">
      <Typography.Paragraph type="secondary">Gulir ke bawah: toolbar tetap terlihat.</Typography.Paragraph>
      <Affix offsetTop={8} target={() => box.current} onChange={setStuck}>
        <Flex
          justify="space-between"
          align="center"
          gap="small"
          className={`rounded-md border border-line bg-surface px-3 py-2 dark:border-line-dark dark:bg-surface-dark ${stuck ? 'shadow-md' : ''}`}
        >
          <span className="text-sm font-medium">PR-2026-00456</span>
          <Flex gap="small">
            <Button size="small">Revisi</Button>
            <Button size="small" type="primary">
              Setujui
            </Button>
          </Flex>
        </Flex>
      </Affix>
      {Array.from({ length: 12 }, (_, i) => (
        <Typography.Paragraph key={i} className="mt-4">
          Baris {i + 1}: rincian barang, jumlah, harga satuan, dan catatan pemakai.
        </Typography.Paragraph>
      ))}
    </div>
  );
}
