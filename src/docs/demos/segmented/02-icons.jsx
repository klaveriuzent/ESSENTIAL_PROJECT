/**
 * title: Ikon dan ganti tampilan
 * title.en: Icons and switching views
 * description: Pilihan boleh berisi ikon saja; isi title supaya pembaca layar dan tooltip bawaan tetap punya nama. Pola umum: memilih tampilan daftar, papan, atau kalender untuk data yang sama. vertical menyusun pilihan dari atas ke bawah.
 * description.en: An option can hold only an icon; set title so screen readers and the native tooltip still have a name. A common pattern: choosing a list, board or calendar view of the same data. vertical stacks the options from top to bottom.
 */
import { useState } from 'react';
import { CalendarIcon, Flex, LayoutGridIcon, ListIcon, Segmented, SquareKanbanIcon } from '@/components';

const views = [
  { value: 'list', icon: <ListIcon />, title: 'Daftar' },
  { value: 'board', icon: <SquareKanbanIcon />, title: 'Papan' },
  { value: 'calendar', icon: <CalendarIcon />, title: 'Kalender' },
];

export default function Demo() {
  const [view, setView] = useState('list');
  return (
    <Flex gap="large" wrap align="flex-start">
      <Flex vertical gap="small">
        <Segmented options={views} value={view} onChange={setView} aria-label="Tampilan" />
        <span className="text-sm text-ink/65 dark:text-ink-dark/65">Tampilan: {views.find((v) => v.value === view)?.title}</span>
      </Flex>
      <Segmented
        options={[
          { value: 'list', icon: <ListIcon />, label: 'Daftar' },
          { value: 'grid', icon: <LayoutGridIcon />, label: 'Kartu' },
        ]}
        aria-label="Susunan"
      />
      <Segmented vertical options={['Ringkasan', 'Rincian', 'Lampiran']} aria-label="Bagian" />
    </Flex>
  );
}
