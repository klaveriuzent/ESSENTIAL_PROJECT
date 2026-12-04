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
          [<C>get_guide</C>, <>Halaman panduan: <C>getting-started</C>, <C>introduction</C>, atau <C>ai-mcp</C> (halaman ini).</>],
          [<C>scaffold_page</C>, <>Menulis halaman lengkap (<C>list</C>, <C>detail</C>, <C>form</C>, <C>dashboard</C>, <C>approval</C>) dari nama entitas dan field-nya, mis. &quot;Buatkan halaman approval Purchase Order dengan field vendor, total, status&quot;.</>],
          [<><C>list_patterns</C> / <C>get_pattern</C></>, <>Resep layar umum, termasuk ringkasan AI, pencarian dengan kalimat, dan isi field dari dokumen.</>],
        ]}
      />
      <P>
        Semua tool menerima <C>lang</C>: <C>id</C> (bawaan) atau <C>en</C>.
      </P>

      <H2>Menghubungkan ke editor</H2>
      <P>
        Server dijalankan oleh editor dengan perintah <C>node mcp/server.js</C>; tidak perlu dibiarkan menyala di
        terminal. Pilih editor yang dipakai:
      </P>

      <H3>Claude Code</H3>
      <P>
        Di folder repo ini sudah ada <C>.mcp.json</C>. Buka Claude Code di folder ini, setujui server{' '}
        <C>essential-ui</C> saat ditanya, lalu cek dengan <C>/mcp</C>. Untuk project lain (mis. aplikasi yang memakai
        paketnya), daftarkan sekali untuk semua project dengan path lengkap ke repo ini:
      </P>
      <CodeBlock>{`claude mcp add --scope user essential-ui -- node D:/path/ke/ESSENTIAL_PROJECT/mcp/server.js`}</CodeBlock>

      <H3>VS Code (GitHub Copilot, mode Agent)</H3>
      <P>
        Di repo ini sudah ada <C>.vscode/mcp.json</C>; buka file itu lalu klik <b>Start</b> di atas nama server. Untuk
        project lain, buat <C>.vscode/mcp.json</C> di project tersebut:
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
# essential-ui MCP server 0.1.0 ready (stdio)`}</CodeBlock>

      <H2>Contoh permintaan ke AI</H2>
      <UL>
        <li>“Buat halaman daftar Purchase Request dengan Table, FilterBar, dan tombol Tambah memakai ESSENTIAL UI.”</li>
        <li>“Form pengajuan cuti: tanggal mulai–selesai, alasan, lampiran, dan tanda tangan. Pakai komponen ESSENTIAL UI.”</li>
        <li>“Komponen apa yang cocok untuk menampilkan rantai approval? Tunjukkan props-nya.”</li>
        <li>“Bagaimana memasang ESSENTIAL UI di aplikasi React lain dan memuat CSS-nya?”</li>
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
