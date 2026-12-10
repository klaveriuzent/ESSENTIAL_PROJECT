/**
 * title: Varian terang
 * title.en: Light variant
 * description: variant="light" memakai warna permukaan halaman, cocok untuk potongan kode pendek di tengah teks bantuan. Di mode gelap kotaknya ikut gelap. Tanpa title dan tab, tombol salin melayang di pojok kanan atas. Teks tombol bisa diganti lewat locale atau ConfigProvider.
 * description.en: variant="light" uses the page surface, good for short snippets inside help text. In dark mode the box turns dark too. Without a title or tabs the copy button floats at the top right. The button texts can be changed with locale or ConfigProvider.
 */
import { CodeBlock } from '@/components';

export default function Demo() {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm">Pasang paketnya di folder proyek:</p>
      <CodeBlock variant="light" language="bash" code="npm install @klaveriuzent/essential-ui" />
      <p className="text-sm">Untuk Blazor, tambahkan baris ini ke _Imports.razor:</p>
      <CodeBlock
        variant="light"
        language="razor"
        code="@using EssentialUI.Blazor"
        locale={{ copy: 'Salin baris' }}
      />
    </div>
  );
}
