import { A, C, H2, Note, P, Table, UL } from './ui.jsx';

export default function Pengantar() {
  return (
    <>
      <P>
        <b>ESSENTIAL UI</b> adalah library UI yang saya buat untuk membangun aplikasi web internal:
        dashboard, halaman master data, form transaksi, dan laporan. Tujuan saya sederhana: setiap aplikasi baru
        tidak perlu lagi membangun kerangka halaman, sidebar, header, dan komponen dasar dari nol.
      </P>

      <H2>Latar belakang</H2>
      <P>
        Aplikasi web internal yang saya bangun, seperti purchasing, approval, dan monitoring, hampir selalu tersusun
        dari pola yang sama: menu samping, header dengan akun pengguna, judul halaman dengan breadcrumb, kotak
        ringkasan angka, lalu tabel dan form. Pola itu terus saya bangun ulang atau salin dari project lama.
        Akibatnya tampilan antar aplikasi tidak seragam, dan bug yang sama harus saya perbaiki di banyak tempat.
      </P>
      <P>
        Alasan kedua adalah keamanan. Serangan lewat paket npm makin sering terjadi: paket yang dibajak, paket palsu
        dengan nama mirip, atau dependensi tersembunyi yang ikut terpasang. Setiap paket membawa paket lain, dan
        semuanya perlu dipantau: aman atau tidak, perlu diperbarui atau tidak. Karena saya mengerjakan banyak
        aplikasi sendirian, pemantauan itu menyita waktu. Jadi saya memilih menulis sendiri hanya komponen yang
        benar-benar dibutuhkan, di atas Tailwind CSS, tanpa library UI besar.
      </P>
      <P>Dengan semua pola itu terkumpul di satu tempat:</P>
      <UL>
        <li>
          <b>Project baru langsung jalan.</b> Kerangka admin yang lengkap dan responsif sudah tersedia sejak hari
          pertama.
        </li>
        <li><b>Tampilan seragam.</b> Semua aplikasi memakai warna, ukuran, dan perilaku yang sama.</li>
        <li>
          <b>Perbaikan cukup sekali.</b> Bug diperbaiki di komponennya, lalu setiap aplikasi tinggal memasang versi
          barunya.
        </li>
        <li>
          <b>Lebih sedikit yang diawasi.</b> Makin sedikit paket yang terpasang, makin sedikit yang perlu dipantau, dan
          kode setiap komponen bisa dibaca langsung di project.
        </li>
        <li>
          <b>Mudah dipelajari.</b> Setiap komponen punya contoh yang bisa dicoba, dan kodenya tinggal disalin.
        </li>
      </UL>

      <H2>Arah pengembangan</H2>
      <P>
        ESSENTIAL UI berawal dari komponen React, dan sekarang sudah tidak terikat pada React saja. Isinya dibagi
        menjadi beberapa paket:
      </P>
      <UL>
        <li>
          <b>React</b> (<C>@klaveriuzent/essential-ui</C>): semua komponen.
        </li>
        <li>
          <b>Core</b> (<C>@klaveriuzent/essential-ui-core</C>): inti tanpa framework (tema, ikon, teks bahasa, logika
          bisnis) yang dipakai paket lain.
        </li>
        <li>
          <b>Web Components</b> (<C>@klaveriuzent/essential-ui-wc</C>): elemen <C>{'<eui-*>'}</C> untuk HTML biasa,
          halaman dari server (ASP.NET, Laravel, Django), Angular, Vue, dan Svelte. Sejak versi 0.3.0.
        </li>
        <li>
          <b>Blazor</b> (<C>Klaveriuzent.EssentialUI.Blazor</C>): komponen Razor bertipe di atas Web Components. Sejak
          versi 0.3.0.
        </li>
        <li>
          <b>Vue 3</b> (<C>@klaveriuzent/essential-ui-vue</C>): komponen Vue di atas Web Components, dengan{' '}
          <C>v-model</C>, slot bernama, dan event, juga untuk Nuxt. Sejak versi 0.4.0.
        </li>
      </UL>
      <P>
        Paket mana untuk framework apa, cara memasang, dan komponen apa saja yang sudah tersedia ada di halaman{' '}
        <A href="#/frameworks">Framework &amp; Paket</A>. Ke depan cakupannya akan saya perluas, dengan fokus tetap pada
        aplikasi web (bukan aplikasi mobile atau desktop):
      </P>
      <UL>
        <li>
          <b>Paket khusus Angular dan Svelte</b>, dengan urutan itu, setelah paket Vue. Sampai rilis, framework tersebut
          memakai Web Components.
        </li>
        <li>
          <b>Pemanggilan API.</b> Fungsi bawaan untuk memanggil endpoint: mengirim permintaan GET, POST, dan lainnya,
          menyisipkan token login, menangani error dan timeout, serta membatalkan permintaan yang sudah tidak
          dibutuhkan. Dengan begitu aplikasi tidak perlu memasang paket HTTP tersendiri.
        </li>
      </UL>

      <H2>Inspirasi</H2>
      <P>
        Saya tidak memakai kode dari library-library di bawah ini. Semua komponen saya tulis ulang sendiri dengan
        Tailwind CSS, tetapi idenya saya ambil dari mereka:
      </P>
      <Table
        head={['Sumber', 'Yang saya ambil']}
        rows={[
          [
            <A href="https://adminlte.io">AdminLTE</A>,
            'Kerangka halaman admin (sidebar, header, footer), mode sidebar mini, warna, dan tampilan small-box/card.',
          ],
          [<A href="https://coreui.io">CoreUI</A>, 'Cara menyusun komponen admin dalam React dan navigasi sidebar berbasis data.'],
          [
            <A href="https://ant.design">Ant Design</A>,
            'Gaya dokumentasi (contoh + kode + tabel API) serta nama komponen dan props: bila antd punya komponen yang setara, saya memakai nama yang sama.',
          ],
          [
            <A href="https://www.telerik.com/kendo-ui">Kendo UI</A>,
            'Arah pengembangan saya ke depan: komponen untuk data dalam jumlah besar seperti grid, filter, dan form kompleks.',
          ],
        ]}
      />

      <H2>Prinsip</H2>
      <P>Prinsip yang saya pegang saat membuat setiap komponen:</P>
      <UL>
        <li>
          <b>Sederhana.</b> Komponen dipakai lewat props yang sedikit dan jelas, misalnya{' '}
          <C>{'<Statistic title="PR" value={150} />'}</C>.
        </li>
        <li>
          <b>Sedikit dependensi, sedikit celah.</b> Paket inti tanpa dependensi, dan paket lain hanya bergantung
          pada paket inti dan platformnya sendiri (React, Vue, atau .NET). Tanpa
          Bootstrap, jQuery, atau library UI besar. Yang tidak saya pasang tidak perlu saya audit. Paket yang tersisa
          adalah proyek besar yang diawasi banyak orang, jadi cukup saya cek berkala dengan <C>npm audit</C>. Sedikit
          dependensi memperkecil risiko, tetapi tidak menghapusnya.
        </li>
        <li>
          <b>Kode bisa dibaca.</b> Setiap komponen adalah satu file yang mudah saya ubah sesuai kebutuhan project.
        </li>
        <li>
          <b>Responsif dan mendukung mode gelap</b> sejak awal.
        </li>
      </UL>

      <H2>Cara dibangun</H2>
      <P>
        Saya membangun project ini dengan bantuan AI. AI mempercepat penulisan kode, sedangkan keputusan desain,
        pengecekan, dan arah project tetap saya yang menentukan.
      </P>
      <P>
        Kredit untuk <b>Claude Opus 5.5</b> dari Anthropic, yang membantu menulis kode, tes, dan dokumentasi project ini:
        dari komponen React, paket inti, Web Components, Blazor, dan Vue, sampai pemeriksaan keamanan dan alur rilisnya.
      </P>
      <P>
        Untuk dokumentasi, saya sempat mempertimbangkan Storybook, tetapi rasanya terlalu besar untuk kebutuhan ini.
        Karena itu saya membuat situs dokumentasi sendiri yang sederhana, bergaya dokumentasi Ant Design, tanpa
        menambah dependensi.
      </P>

      <H2>Teknologi</H2>
      <P>Teknologi yang saya pakai:</P>
      <Table
        head={['Teknologi', 'Versi', 'Kegunaan']}
        rows={[
          ['React', '19', 'Paket React'],
          ['Vue', '3.5', 'Paket Vue'],
          ['.NET', '8 / 10', 'Paket Blazor'],
          ['TypeScript', '5.9', 'Tipe (mode strict) di paket inti, Web Components, Vue, dan React'],
          ['Vite', '8', 'Server pengembangan dan build'],
          ['Tailwind CSS', '4', 'Styling'],
          ['Lucide', '1.x', 'Bentuk ikon'],
          ['Source Sans 3', '-', 'Font'],
        ]}
      />

      <Note title="Lanjut ke mana?">
        Baca <A href="#/getting-started">Memulai</A> untuk prasyarat dan cara menjalankan project, lalu lihat contoh
        lengkapnya di <A href="#/adminlayout">AdminLayout</A>. Aplikasi Anda bukan React? Mulai dari{' '}
        <A href="#/frameworks">Framework &amp; Paket</A>.
      </Note>
    </>
  );
}
