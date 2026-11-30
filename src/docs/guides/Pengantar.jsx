import { A, C, H2, Note, P, Table, UL } from './ui.jsx';

export default function Pengantar() {
  return (
    <>
      <P>
        <b>ESSENTIAL UI</b> adalah kumpulan komponen React yang saya buat untuk membangun aplikasi web internal:
        dashboard, halaman master data, form transaksi, dan laporan. Tujuan saya sederhana: setiap aplikasi baru
        tidak perlu lagi membangun kerangka halaman, sidebar, header, dan komponen dasar dari nol.
      </P>

      <H2>Latar belakang</H2>
      <P>
        Aplikasi web yang biasa saya kerjakan, seperti sistem purchasing, approval, atau monitoring, hampir selalu
        punya pola yang sama: menu di samping, header dengan akun user, judul halaman dengan breadcrumb, kotak
        ringkasan angka, lalu tabel dan form. Selama ini saya sering membuat ulang atau menyalin pola itu antar
        project, sehingga tampilannya tidak seragam dan perbaikan bug harus saya ulang di banyak tempat.
      </P>
      <P>
        Ada alasan kedua: keamanan. Saya semakin waspada dengan serangan siber lewat paket npm, seperti paket yang
        dibajak, paket palsu dengan nama mirip, atau dependensi tersembunyi. Setiap modul yang saya pasang ikut
        membawa modul lain, dan semuanya perlu dicek satu per satu: aman atau tidak, perlu diperbarui atau tidak.
        Sebagai satu orang yang membangun banyak aplikasi internal, pekerjaan itu menyita waktu saya. Karena itu
        saya membuat ESSENTIAL UI hanya berisi komponen yang benar-benar saya butuhkan, ditulis sendiri di atas React
        dan Tailwind CSS, tanpa library UI besar.
      </P>
      <P>Saya mengumpulkan pola-pola itu dalam satu tempat supaya:</P>
      <UL>
        <li><b>Lebih cepat memulai.</b> Project baru saya langsung punya kerangka admin yang lengkap dan responsif.</li>
        <li><b>Tampilan konsisten.</b> Semua aplikasi saya memakai warna, ukuran, dan perilaku yang sama.</li>
        <li><b>Mudah dirawat.</b> Perbaikan cukup saya lakukan sekali di komponennya.</li>
        <li>
          <b>Lebih sedikit yang perlu diawasi.</b> Makin sedikit paket yang saya pasang, makin sedikit yang perlu saya
          pantau, dan kode setiap komponen bisa saya baca serta periksa langsung di project.
        </li>
        <li>
          <b>Mudah dipelajari.</b> Setiap komponen punya contoh yang bisa dicoba dan kodenya tinggal disalin.
        </li>
      </UL>

      <H2>Inspirasi</H2>
      <P>
        Saya tidak memakai kode dari library-library di bawah ini. Semua komponen saya tulis ulang dengan React dan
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
          <b>Sedikit dependensi, sedikit celah.</b> Saya hanya memakai React, Tailwind CSS, dan ikon Lucide, tanpa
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
        Untuk dokumentasi, saya sempat mempertimbangkan Storybook, tetapi rasanya terlalu besar untuk kebutuhan ini.
        Karena itu saya membuat situs dokumentasi sendiri yang sederhana, bergaya dokumentasi Ant Design, tanpa
        menambah dependensi.
      </P>

      <H2>Teknologi</H2>
      <P>Teknologi yang saya pakai:</P>
      <Table
        head={['Teknologi', 'Versi', 'Kegunaan']}
        rows={[
          ['React', '19', 'Membangun komponen'],
          ['Vite', '8', 'Server pengembangan dan build'],
          ['Tailwind CSS', '4', 'Styling'],
          ['Lucide', '1.x', 'Ikon'],
          ['Source Sans 3', '-', 'Font'],
        ]}
      />

      <Note title="Lanjut ke mana?">
        Baca <A href="#/getting-started">Memulai</A> untuk prasyarat dan cara menjalankan project, lalu lihat contoh
        lengkapnya di <A href="#/adminlayout">AdminLayout</A>.
      </Note>
    </>
  );
}
