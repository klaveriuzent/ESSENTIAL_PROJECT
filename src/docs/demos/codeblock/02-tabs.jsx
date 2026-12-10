/**
 * title: Beberapa bahasa dalam tab
 * title.en: Several languages in tabs
 * description: items membuat satu tab per versi kode, masing-masing dengan language sendiri. Tab bisa dipindah dengan panah kiri/kanan, Home, dan End. Tombol salin menyalin kode di tab yang sedang terbuka. Pakai activeKey dan onChange bila tab yang dipilih perlu diingat, mis. agar semua contoh di halaman memakai bahasa yang sama.
 * description.en: items makes one tab per version of the code, each with its own language. Move between tabs with the left/right arrows, Home, and End. The copy button copies the code of the open tab. Use activeKey and onChange when the picked tab should be remembered, e.g. so every sample on the page shows the same language.
 */
import { useState } from 'react';
import { CodeBlock } from '@/components';

const items = [
  {
    key: 'react',
    label: 'React',
    language: 'jsx',
    code: `<Button type="primary" icon="plus" onClick={() => setOpen(true)}>
  Buat permintaan
</Button>`,
  },
  {
    key: 'html',
    label: 'HTML',
    language: 'html',
    code: `<eui-button type="primary" icon="plus">Buat permintaan</eui-button>
<script>
  document.querySelector('eui-button').addEventListener('click', () => openForm());
</script>`,
  },
  {
    key: 'vue',
    label: 'Vue',
    language: 'vue',
    code: `<EuiButton type="primary" icon="plus" @click="open = true">Buat permintaan</EuiButton>`,
  },
  {
    key: 'blazor',
    label: 'Blazor',
    language: 'razor',
    code: `<EuiButton Type="ButtonType.Primary" Icon="plus" OnClick="Open">Buat permintaan</EuiButton>

@code {
    bool open;
    void Open() => open = true;
}`,
  },
];

export default function Demo() {
  const [tab, setTab] = useState('react');
  return <CodeBlock items={items} activeKey={tab} onChange={setTab} />;
}
