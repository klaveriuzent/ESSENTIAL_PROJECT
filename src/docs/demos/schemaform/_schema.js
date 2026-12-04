// Purchase request schema shared by the SchemaForm demos. Plain JSON: it could come from a database.
export const PR_SCHEMA = {
  layout: 'vertical',
  columns: 2,
  sections: [
    {
      title: 'Informasi permintaan',
      description: 'Data umum purchase request.',
      fields: [
        { name: 'title', label: 'Judul PR', required: true, placeholder: 'mis. Perangkat B untuk gudang', span: 'full', rules: [{ min: 5, message: 'Minimal 5 karakter' }] },
        {
          name: 'type',
          label: 'Jenis pembelian',
          type: 'radio',
          required: true,
          defaultValue: 'opex',
          options: [
            { label: 'Operasional', value: 'opex' },
            { label: 'Investasi (capex)', value: 'capex' },
          ],
          props: { optionType: 'button' },
        },
        { name: 'needBy', label: 'Dibutuhkan tanggal', type: 'date', required: true },
        { name: 'costCenter', label: 'Cost center', type: 'select', optionsKey: 'costCenters', required: true, placeholder: 'Pilih cost center', props: { showSearch: true } },
        { name: 'vendor', label: 'Vendor usulan', type: 'select', optionsKey: 'vendors', placeholder: 'Pilih vendor', props: { allowClear: true }, help: 'Kosongkan bila belum ada vendor.' },
      ],
    },
    {
      title: 'Investasi',
      description: 'Muncul hanya untuk pembelian capex.',
      visibleWhen: { field: 'type', eq: 'capex' },
      fields: [
        { name: 'assetClass', label: 'Kelas aset', type: 'select', required: true, placeholder: 'Pilih kelas aset', options: ['Peralatan kantor', 'Mesin produksi', 'Kendaraan', 'Perangkat IT'] },
        { name: 'usefulLife', label: 'Umur manfaat (tahun)', type: 'number', required: true, props: { min: 1, max: 30 } },
      ],
    },
    {
      title: 'Nilai dan lampiran',
      fields: [
        { name: 'amount', label: 'Perkiraan nilai', type: 'currency', required: true, help: 'Di atas Rp 50.000.000 wajib diberi alasan.' },
        { name: 'urgent', label: 'Mendesak', type: 'switch' },
        {
          name: 'justification',
          label: 'Alasan nilai besar',
          type: 'textarea',
          span: 'full',
          visibleWhen: { field: 'amount', gt: 50000000 },
          requiredWhen: { field: 'amount', gt: 50000000 },
          placeholder: 'Kenapa pembelian ini perlu dan tidak bisa ditunda?',
        },
        { name: 'quotes', label: 'Lampiran penawaran', type: 'upload', span: 'full', props: { multiple: true } },
      ],
    },
  ],
};

/** Option lists by key, e.g. master data loaded from a server. */
export const MASTER = {
  costCenters: [
    { label: 'CC-101 Gudang', value: 'CC-101' },
    { label: 'CC-204 Produksi', value: 'CC-204' },
    { label: 'CC-310 Keuangan', value: 'CC-310' },
  ],
  vendors: [
    { label: 'PT Alfa Komputer', value: 'V-001' },
    { label: 'CV Foxtrot Safety', value: 'V-002' },
    { label: 'PT Bravo Teknik', value: 'V-003' },
  ],
};
