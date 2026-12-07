import { A, C, CodeBlock, H2, H3, Note, OL, P, Table, UL } from './ui.jsx';

export default function PakaiDenganAI() {
  return (
    <>
      <P>
        Repo ini punya server <A href="https://modelcontextprotocol.io">MCP</A> (Model Context Protocol) di folder{' '}
        <C>mcp/</C>. Setelah dihubungkan, asisten AI di editor bisa membaca daftar komponen, tabel API, contoh kode, dan
        halaman panduan ESSENTIAL UI sendiri saat menulis kode, jadi kode yang dibuatnya memakai props dan pola yang
        benar.
      </P>
      <UL>
        <li>
          Datanya dibaca langsung dari <C>src/docs/pages.js</C> dan <C>src/docs/demos/</C>, sama dengan yang tampil di
          situs dokumentasi ini, jadi tidak ada yang perlu diperbarui terpisah.
        </li>
        <li>
          Berjalan di komputer sendiri dari repo lokal, hanya membaca file, dan tidak butuh paket tambahan: cukup
          Node.js (lihat <A href="#/getting-started">Memulai</A>).
        </li>
      </UL>

      <H2>Tool yang tersedia</H2>
      <Table
        head={['Tool', 'Isi']}
        rows={[
          [<C>list_components</C>, 'Semua komponen dan panduan per grup menu, dengan id dan keterangan singkatnya.'],
          [
            <C>get_component</C>,
            <>
              Satu komponen: keterangan, baris import, tabel props (nama, keterangan, tipe, default), dan semua contohnya
              lengkap dengan kode. Terima id (<C>table</C>), nama tabel (<C>Form.Item</C>), atau judul.
            </>,
          ],
          [<C>search_docs</C>, <>Cari komponen dengan kata kunci bahasa Indonesia atau Inggris, mis. <C>tanda tangan</C>, <C>approval</C>, <C>upload</C>.</>],
          [<C>get_guide</C>, <>Halaman panduan: <C>getting-started</C>, <C>frameworks</C>, <C>introduction</C>, <C>theme-builder</C>, atau <C>ai-mcp</C> (halaman ini).</>],
          [
            <C>get_framework_guide</C>,
            <>
              Cara memasang, setup, contoh, dan aturan binding untuk satu stack: <C>react</C>, <C>html</C>,{' '}
              <C>web-components</C>, <C>aspnet</C>, <C>blazor</C>, <C>angular</C>, <C>vue</C>, <C>svelte</C>,{' '}
              <C>laravel</C>, <C>django</C>. Tanpa argumen: tabel paket mana untuk framework apa.
            </>,
          ],
          [<C>scaffold_page</C>, <>Menulis halaman React lengkap (<C>list</C>, <C>detail</C>, <C>form</C>, <C>dashboard</C>, <C>approval</C>) dari nama entitas dan field-nya, mis. &quot;Buatkan halaman approval Purchase Order dengan field vendor, total, status&quot;.</>],
          [<><C>list_patterns</C> / <C>get_pattern</C></>, <>Resep layar umum, termasuk ringkasan AI, pencarian dengan kalimat, dan isi field dari dokumen.</>],
        ]}
      />
      <P>
        Semua tool menerima <C>lang</C>: <C>id</C> (bawaan) atau <C>en</C>. <C>list_components</C>,{' '}
        <C>get_component</C>, dan <C>scaffold_page</C> juga menerima <C>framework</C> (<C>react</C>,{' '}
        <C>web-components</C>, <C>html</C>, <C>angular</C>, <C>vue</C>, <C>svelte</C>, <C>blazor</C>):{' '}
        <C>get_component</C> lalu memberi cara pakai di framework itu (elemen <C>{'<eui-*>'}</C>, komponen Vue, atau komponen Blazor),
        atau menyebut terus terang bahwa komponennya belum ada beserta pilihan terdekat. <C>scaffold_page</C> untuk
        sementara hanya menulis kode React.
      </P>
      <Note title="AI memilih paket sesuai aplikasi">
        Server memberi tahu AI untuk mengenali stack aplikasi lebih dulu (dependensi di <C>package.json</C>, atau file{' '}
        <C>*.csproj</C> untuk Blazor dan ASP.NET), lalu memakai paket dan sintaks yang cocok, dan tidak pernah mencampur
        komponen React ke aplikasi non-React. Lihat <A href="#/frameworks">Framework &amp; Paket</A>.
      </Note>

      <H2>Menghubungkan ke editor</H2>
      <P>
        Server dijalankan oleh editor dengan perintah <C>node mcp/server.js</C>; tidak perlu dibiarkan menyala di
        terminal. Pilih editor yang dipakai:
      </P>

      <H3>Claude Code</H3>
      <Note type="warning" title="File konfigurasi di repo sengaja kosong">
        <C>.mcp.json</C> dan <C>.vscode/mcp.json</C> di repo ini sengaja disimpan kosong, jadi tidak ada server yang
        langsung jalan hanya karena repo dibuka. Tambahkan servernya sendiri dengan salah satu cara di bawah, dan
        sebaiknya jangan commit perubahan file itu.
      </Note>
      <P>
        Di folder repo ini, daftarkan servernya untuk Anda sendiri (tersimpan di pengaturan lokal Claude Code, bukan di
        repo), lalu cek dengan <C>/mcp</C>:
      </P>
      <CodeBlock>{`claude mcp add essential-ui -- node mcp/server.js`}</CodeBlock>
      <P>
        Untuk project lain (mis. aplikasi yang memakai paketnya), daftarkan sekali untuk semua project dengan path
        lengkap ke repo ini:
      </P>
      <CodeBlock>{`claude mcp add --scope user essential-ui -- node D:/path/ke/ESSENTIAL_PROJECT/mcp/server.js`}</CodeBlock>

      <H3>VS Code (GitHub Copilot, mode Agent)</H3>
      <P>
        Isi <C>.vscode/mcp.json</C> seperti di bawah (di repo ini file itu ada tetapi kosong; untuk project lain, buat
        file itu di project tersebut), lalu klik <b>Start</b> di atas nama server. Bisa juga lewat perintah{' '}
        <b>MCP: Add Server</b> agar tersimpan di pengaturan pengguna, bukan di repo:
      </P>
      <CodeBlock>{`{
  "servers": {
    "essential-ui": {
      "type": "stdio",
      "command": "node",
      "args": ["D:/path/ke/ESSENTIAL_PROJECT/mcp/server.js"]
    }
  }
}`}</CodeBlock>

      <H3>ChatGPT (Codex)</H3>
      <P>
        Codex dari OpenAI (CLI, ekstensi VS Code, dan aplikasi desktop ChatGPT) membaca server MCP lokal dari satu file
        yang sama, <C>~/.codex/config.toml</C>. Daftarkan sekali lewat terminal:
      </P>
      <CodeBlock>{`codex mcp add essential-ui -- node D:/path/ke/ESSENTIAL_PROJECT/mcp/server.js
codex mcp list   # cek server sudah terdaftar`}</CodeBlock>
      <P>
        Atau tulis langsung di <C>~/.codex/config.toml</C>. Formatnya TOML, bukan JSON:
      </P>
      <CodeBlock>{`[mcp_servers.essential-ui]
command = "node"
args = ["D:/path/ke/ESSENTIAL_PROJECT/mcp/server.js"]`}</CodeBlock>
      <Note type="warning" title="ChatGPT di browser (chatgpt.com)">
        Konektor MCP di ChatGPT versi web (Settings → Apps &amp; Connectors, mode Developer) hanya bisa memanggil server
        yang bisa diakses lewat internet (HTTPS), sedangkan server ini berjalan lokal di komputer sendiri. Untuk
        ChatGPT, pakai Codex seperti di atas.
      </Note>

      <H3>Cursor, Claude Desktop, dan lainnya</H3>
      <P>
        Kebanyakan aplikasi lain memakai format <C>mcpServers</C>: di Cursor file <C>.cursor/mcp.json</C> (per
        project) atau <C>~/.cursor/mcp.json</C> (semua project), di Claude Desktop menu <b>Settings → Developer → Edit
        Config</b>.
      </P>
      <CodeBlock>{`{
  "mcpServers": {
    "essential-ui": {
      "command": "node",
      "args": ["D:/path/ke/ESSENTIAL_PROJECT/mcp/server.js"]
    }
  }
}`}</CodeBlock>
      <Note type="info" title="Path di Windows">
        Ganti <C>D:/path/ke/ESSENTIAL_PROJECT</C> dengan lokasi repo di komputer masing-masing. Garis miring biasa (
        <C>/</C>) bisa dipakai di Windows; kalau memakai backslash di file JSON, tulis dobel (<C>\\</C>).
      </Note>

      <H2>Mengecek servernya</H2>
      <P>Jalankan dari folder repo. Kalau muncul tulisan berikut, server siap; tekan Ctrl+C untuk berhenti:</P>
      <CodeBlock>{`npm run mcp
# essential-ui MCP server 0.2.0 ready (stdio)   (versinya mengikuti package.json)`}</CodeBlock>

      <H2>Contoh permintaan ke AI</H2>
      <UL>
        <li>“Buat halaman daftar Purchase Request dengan Table, FilterBar, dan tombol Tambah memakai ESSENTIAL UI.”</li>
        <li>“Form pengajuan cuti: tanggal mulai–selesai, alasan, lampiran, dan tanda tangan. Pakai komponen ESSENTIAL UI.”</li>
        <li>“Komponen apa yang cocok untuk menampilkan rantai approval? Tunjukkan props-nya.”</li>
        <li>“Bagaimana memasang ESSENTIAL UI di aplikasi React lain dan memuat CSS-nya?”</li>
        <li>“Aplikasi saya Angular: tampilkan daftar PO dengan tabel ESSENTIAL UI.” (AI memakai elemen <C>{'<eui-table>'}</C>, bukan komponen React.)</li>
      </UL>
      <P>
        Menyebut “ESSENTIAL UI” di permintaan membantu AI memakai tool ini lebih dulu daripada menebak props.
      </P>

      <H2>Setelah docs berubah</H2>
      <OL>
        <li>
          Ambil perubahan terbaru repo (<C>git pull</C>).
        </li>
        <li>
          Contoh kode dibaca ulang setiap kali tool dipanggil. Perubahan di <C>src/docs/pages.js</C> (tabel API, daftar
          komponen) baru terbaca setelah server dijalankan ulang: di Claude Code lewat <C>/mcp</C>, di VS Code dengan{' '}
          <b>Restart</b> di <C>.vscode/mcp.json</C>.
        </li>
      </OL>
    </>
  );
}
