import ThemeBuilderTool from './ThemeBuilderTool.jsx';
import { A, C, CodeBlock, H2, Note, P, UL } from './ui.jsx';

export default function PembuatTema() {
  return (
    <>
      <ThemeBuilderTool />

      <H2>Cara memakai hasilnya</H2>
      <UL>
        <li>
          <strong>CSS</strong>: mengganti warna untuk seluruh aplikasi. Taruh blok <C>@theme</C> setelah{' '}
          <C>@import "@klaveriuzent/essential-ui/theme.css"</C> (aplikasi Tailwind), atau blok <C>:root</C> setelah{' '}
          <C>@klaveriuzent/essential-ui/style.css</C> (CSS jadi).
        </li>
        <li>
          <strong>ConfigProvider</strong>: mengganti warna untuk bagian yang dibungkusnya saja, mis. satu modul atau satu
          perusahaan dalam aplikasi multi-perusahaan. Popup yang dibuka dari dalamnya (Select, DatePicker, Modal) ikut
          memakai warna yang sama.
        </li>
      </UL>
      <CodeBlock>{`<ConfigProvider theme={{ primary: '#6d28d9' }}>
  <ModulPengadaan />
</ConfigProvider>`}</CodeBlock>

      <Note title="Warna versi terang untuk mode gelap">
        Di mode gelap, teks berwarna (link, ikon) memakai versi terang dari warna utama supaya tetap terbaca. Kalau tidak
        diisi, versi terang ini dihitung otomatis dari warna utamanya; isi <C>primaryLight</C> dan sejenisnya bila ingin
        menentukannya sendiri.
      </Note>
      <Note type="warning" title="Periksa kontras">
        Tombol utama memakai teks putih di atas warna utama. Warna yang terlalu terang (kuning, hijau muda) membuat
        teksnya sulit dibaca; pemeriksa kontras di atas memberi tanda bila rasionya di bawah 4,5 : 1.
      </Note>
      <P>
        Bahasa dan format angka juga diatur lewat <C>ConfigProvider</C>; lihat <A href="#/configprovider">ConfigProvider</A>.
      </P>
    </>
  );
}
