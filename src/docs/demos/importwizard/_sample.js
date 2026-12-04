// Sample vendor files for the ImportWizard demos: an untidy spreadsheet like the ones people really send
// (a title row above the table, header names that differ from the fields, a duplicate, a few wrong values).

export const VENDOR_FIELDS = [
  { key: 'code', title: 'Kode vendor', required: true, unique: true, width: 110, synonyms: ['vendor code', 'no vendor', 'kode'], validate: (v) => (/^V-\d{4}$/.test(v) ? null : 'Format V-1234') },
  { key: 'name', title: 'Nama vendor', required: true, width: 200, synonyms: ['vendor name', 'nama perusahaan', 'perusahaan'] },
  { key: 'npwp', title: 'NPWP', width: 160, validate: (v) => (/^\d{15,16}$/.test(String(v).replace(/[.-]/g, '')) ? null : 'NPWP 15–16 digit') },
  { key: 'category', title: 'Kategori', type: 'select', width: 110, required: true, options: ['IT', 'Safety', 'ATK', 'Peralatan', 'Jasa'], synonyms: ['category', 'jenis'] },
  { key: 'email', title: 'Email', width: 200, synonyms: ['e-mail', 'surel'], validate: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? null : 'Email tidak valid') },
  { key: 'limit', title: 'Limit kredit', type: 'currency', width: 150, min: 0, synonyms: ['credit limit', 'plafon'] },
  { key: 'since', title: 'Terdaftar sejak', type: 'date', width: 120, synonyms: ['tanggal daftar', 'registered'] },
];

export const TEMPLATE_ROWS = [{ code: 'V-0001', name: 'PT Contoh Vendor', npwp: '012345678901000', category: 'IT', email: 'sales@contoh.co.id', limit: 250000000, since: '2026-01-05' }];

/** The untidy sample as sheet rows (for writeXlsx). */
export function sampleSheetRows() {
  return [
    ['Daftar vendor baru — dikirim tim pengadaan, Desember 2026'],
    [],
    ['Vendor Code', 'Nama Perusahaan', 'NPWP', 'Jenis', 'E-mail', 'Credit Limit (Rp)', 'Tanggal Daftar', 'Catatan'],
    ['V-2101', 'PT Alfa Komputer', '01.234.567.8-901.000', 'IT', 'sales@alfakomputer.example', 250000000, new Date(2025, 0, 4), ''],
    ['V-2102', 'CV Foxtrot Safety', '023456789012000', 'safety', 'order@foxtrot.example', '75.000.000', '04/02/2025', 'APD'],
    ['V-2103', 'PT Charlie Stationery', '034567890123000', 'ATK', 'cs@charliestationery', 50000000, new Date(2025, 2, 10), 'email salah'],
    ['V-2101', 'PT Alfa Komputer Cabang', '045678901234000', 'IT', 'cabang@alfakomputer.example', 100000000, new Date(2025, 3, 1), 'kode dobel'],
    ['V-2105', 'PT Bravo Teknik', '0567', 'Peralatan', 'info@bravoteknik.example', 'seratus juta', '31/02/2025', 'npwp & tanggal salah'],
    ['V2106', 'PT Delta Supply', '067890123456000', 'Logistik', 'po@deltasupply.example', 300000000, new Date(2025, 5, 20), 'kode & kategori salah'],
    [],
    ['V-2107', 'PT Kilo Jasa', '078901234567000', 'Jasa', 'admin@kiloindah.example', 120000000, new Date(2025, 6, 7), ''],
    ['V-2108', '', '089012345678000', 'IT', 'halo@tanpanama.example', 10000000, new Date(2025, 7, 1), 'nama kosong'],
  ];
}

/** The same sample as CSV text (semicolons, like spreadsheets set to Indonesian save it). */
export function sampleCsv() {
  const fmt = (v) => (v instanceof Date ? `${String(v.getDate()).padStart(2, '0')}/${String(v.getMonth() + 1).padStart(2, '0')}/${v.getFullYear()}` : String(v ?? ''));
  return sampleSheetRows()
    .slice(2)
    .map((r) => r.map((v) => (/[;"\n]/.test(fmt(v)) ? `"${fmt(v).replace(/"/g, '""')}"` : fmt(v))).join(';'))
    .join('\r\n');
}
