import { GUIDE_ORDER } from '../frameworks.js';
import { Conventions, PackageStatusTable, Security, StackGuide, StackTable, SupportMatrix, roadmapText } from './FrameworkParts.jsx';
import { A, C, H2, Note, P } from './ui.jsx';

export default function FrameworkPaket() {
  return (
    <>
      <P>
        ESSENTIAL UI sekarang tersedia dalam beberapa paket. Tampilan, nama komponen, nama prop, dan nama bagiannya
        sama di semua paket, jadi contoh dan tabel API di situs ini tetap berlaku. Yang berbeda hanya cara menulisnya
        di framework masing-masing. Pilih paket sesuai aplikasi Anda, lalu ikuti cara memasang dan contohnya di bawah.
      </P>
      <Note title="Satu aturan penting">
        Komponen React hanya untuk aplikasi React (dan Preact). Di aplikasi lain, jangan mencampur komponen React;
        pakai elemen <C>{'<eui-*>'}</C> dari paket Web Components, komponen <C>Eui*</C> dari paket Vue, atau komponen{' '}
        <C>Eui*</C> di Blazor.
      </Note>

      <H2>Paket mana untuk framework apa</H2>
      <StackTable lang="id" />

      <H2>Paket dan statusnya</H2>
      <PackageStatusTable lang="id" />
      <P>
        Paket Web Components dan Blazor dirilis pertama kali di versi 0.3.0, paket Vue (<C>@klaveriuzent/essential-ui-vue</C>)
        di versi 0.4.0: komponen Vue dengan <C>v-model</C>, slot bernama, event, tipe TypeScript, dan plugin, juga untuk
        Nuxt. Berikutnya menyusul paket khusus dengan urutan: <b>{roadmapText('id')}</b>. Sampai paket khusus itu rilis,
        Angular dan Svelte memakai Web Components seperti di bawah, dan caranya tetap bisa dipakai setelahnya.
      </P>

      <H2>Memasang dan contoh per framework</H2>
      <P>
        Semua paket ada di GitHub Packages. Untuk npm, buat file <C>.npmrc</C> di folder aplikasi seperti di contoh;{' '}
        <C>GITHUB_TOKEN</C> adalah token GitHub dengan izin <C>read:packages</C> (wajib walaupun repo-nya publik).
      </P>
      {GUIDE_ORDER.map((id) => (
        <StackGuide key={id} id={id} lang="id" />
      ))}

      <H2>Aturan elemen {'<eui-*>'}</H2>
      <P>
        Berlaku untuk semua framework yang memakai Web Components, dan juga menjadi dasar komponen Blazor:
      </P>
      <Conventions lang="id" />

      <H2>Catatan keamanan</H2>
      <Security lang="id" />

      <H2>Dukungan per komponen</H2>
      <P>
        Tabel ini dibuat dari <C>src/docs/frameworks.js</C>. Test memastikan isinya sama dengan elemen yang benar-benar
        ada di paket Web Components, komponen di paket Vue dan Blazor, dan versi paketnya sama dengan file paketnya. Komponen
        yang belum ada di Web Components bisa dipakai di React dulu, atau ganti dengan yang paling dekat (mis.{' '}
        <C>{'<eui-input type="number">'}</C> untuk InputNumber).
      </P>
      <SupportMatrix lang="id" />

      <Note title="Lanjut ke mana?">
        Contoh untuk tiap komponen ada di halamannya, di bagian <b>Pakai di framework lain</b>. Asisten AI bisa membaca
        semua ini lewat server MCP: lihat <A href="#/ai-mcp">Pakai dengan AI</A>.
      </Note>
    </>
  );
}
