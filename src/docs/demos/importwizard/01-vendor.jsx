/**
 * title: Impor master vendor
 * title.en: Importing vendor master data
 * description: Unggah file .xlsx atau .csv (seret ke kotak atau klik), atau unduh contoh file di bawah lalu unggah. Langkah Map columns mencocokkan kolom file dengan field secara otomatis lewat nama header dan synonyms (mis. "Vendor Code" → Kode vendor), baris judul di atas tabel dilewati, dan field wajib yang belum terpetakan menahan tombol Next. Langkah Review menampilkan setiap baris dengan sel bermasalah bertanda merah (format, wajib, opsi, duplikat untuk field unique, dan validate sendiri) yang bisa diperbaiki langsung; "Only rows with problems" menyaring barisnya. Import mengirim hanya baris tanpa masalah ke onImport. Download template membuat file .xlsx dari definisi fields.
 * description.en: Upload an .xlsx or .csv file (drop it on the box or click), or download a sample file below and upload that. The Map columns step matches the file's columns to the fields automatically by header name and synonyms (e.g. "Vendor Code" → Vendor code), skips a title row above the table, and holds Next while a required field is unmapped. The Review step shows every row with problem cells marked red (format, required, options, duplicates of unique fields, and your own validate) that can be fixed in place; "Only rows with problems" filters them. Import sends only the rows without problems to onImport. Download template makes an .xlsx file from the field definitions.
 */
import { useState } from 'react';
import { Button, ImportWizard, Table } from '@/components';
import { downloadBytes, writeXlsx } from '@klaveriuzent/essential-ui-core/xlsx/xlsx.js';
import { TEMPLATE_ROWS, VENDOR_FIELDS, sampleCsv, sampleSheetRows } from './_sample.js';

const LOCALE = {
  steps: ['Unggah', 'Petakan kolom', 'Periksa', 'Impor'],
  stepLabel: (n) => `Langkah ${n}`,
  drop: 'Seret file Excel (.xlsx) atau CSV ke sini',
  choose: 'atau klik untuk memilih file',
  dragging: 'Lepaskan untuk membaca file',
  template: 'Unduh template',
  templateHint: 'Mulai dari template agar kolomnya cocok.',
  reading: 'Membaca file…',
  unreadable: 'File ini tidak bisa dibaca. Gunakan file .xlsx atau .csv.',
  empty: 'Tidak ada baris di file ini.',
  sheet: 'Sheet',
  rowsFound: (n) => `${n} baris data`,
  headerRow: (n) => `header di baris ${n}`,
  field: 'Field',
  column: 'Kolom di file',
  sample: 'Contoh isi',
  notImported: '— tidak diimpor —',
  required: 'Wajib',
  requiredMissing: (n) => `${n} field wajib belum dipetakan`,
  allMapped: 'Semua field wajib sudah dipetakan',
  back: 'Kembali',
  next: 'Lanjut',
  changeFile: 'Pilih file lain',
  onlyProblems: 'Hanya baris bermasalah',
  total: 'Baris',
  withProblems: 'Bermasalah',
  ready: 'Siap',
  fileRow: 'Baris',
  duplicate: (v) => `Muncul lebih dari sekali di file: ${v}`,
  fixHint: 'Perbaiki sel langsung di sini: ketik di atasnya atau tempel dari Excel.',
  importN: (n) => `Impor ${n} baris`,
  skipNote: (n) => `${n} baris bermasalah akan dilewati.`,
  allValid: 'Semua baris siap.',
  nothing: 'Tidak ada baris tanpa masalah untuk diimpor.',
  importing: 'Mengimpor…',
  done: (n) => `${n} baris berhasil diimpor`,
  doneSkipped: (n) => `${n} baris dilewati karena bermasalah.`,
  again: 'Impor file lain',
  failed: 'Impor gagal',
  grid: { required: 'Wajib diisi', number: 'Isi dengan angka', date: 'Isi tanggal (dd/mm/yyyy)', option: 'Pilih salah satu opsi', min: (v) => `Minimal ${v}`, errors: (n) => `${n} masalah`, noErrors: 'Tidak ada masalah', cellLabel: (r, c) => `Baris ${r}, ${c}`, undo: 'Batalkan', redo: 'Ulangi', deleteRow: 'Hapus baris' },
};

const rupiah = (v) => (typeof v === 'number' ? `Rp ${v.toLocaleString('id-ID')}` : '');

export default function Demo() {
  const [imported, setImported] = useState([]);

  const downloadSample = async () => downloadBytes(await writeXlsx([{ name: 'Vendor', rows: sampleSheetRows() }]), 'contoh-vendor.xlsx');
  const downloadCsv = () => downloadBytes(new TextEncoder().encode('﻿' + sampleCsv()), 'contoh-vendor.csv', 'text/csv;charset=utf-8');

  return (
    <div className="mx-auto grid max-w-5xl gap-4">
      <ImportWizard
        fields={VENDOR_FIELDS}
        templateRows={TEMPLATE_ROWS}
        templateName="template-vendor"
        locale={LOCALE}
        onImport={async (rows) => {
          // e.g. POST to the server; here a short wait stands in for it
          await new Promise((r) => setTimeout(r, 800));
          setImported((list) => [...list, ...rows]);
        }}
      />
      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3 text-xs text-ink/65 dark:border-line-dark dark:text-ink-dark/65">
        Contoh file untuk dicoba:
        <Button size="small" onClick={downloadSample}>
          contoh-vendor.xlsx
        </Button>
        <Button size="small" onClick={downloadCsv}>
          contoh-vendor.csv
        </Button>
      </div>
      {imported.length > 0 && (
        <Table
          size="small"
          pagination={false}
          rowKey="code"
          dataSource={imported}
          title={() => <span className="font-semibold">Vendor yang sudah diimpor ({imported.length})</span>}
          columns={[
            { title: 'Kode', dataIndex: 'code', width: 90 },
            { title: 'Nama', dataIndex: 'name' },
            { title: 'Kategori', dataIndex: 'category', width: 100 },
            { title: 'Limit kredit', dataIndex: 'limit', align: 'right', render: rupiah },
          ]}
        />
      )}
    </div>
  );
}
