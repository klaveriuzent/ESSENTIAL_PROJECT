/** Company → plant → warehouse, shared by the Cascader demos. */
export const LOCATIONS = [
  {
    value: 'SIM',
    label: 'PT Sinar Inti Mandiri',
    children: [
      {
        value: 'MDN1',
        label: 'Plant Medan',
        children: [
          { value: 'WH-MDN-01', label: 'Gudang Bahan Baku' },
          { value: 'WH-MDN-02', label: 'Gudang Sparepart' },
          { value: 'WH-MDN-03', label: 'Gudang Barang Jadi' },
        ],
      },
      {
        value: 'PKU1',
        label: 'Plant Pekanbaru',
        children: [
          { value: 'WH-PKU-01', label: 'Gudang Bahan Baku' },
          { value: 'WH-PKU-02', label: 'Gudang Pupuk' },
        ],
      },
      { value: 'JKT0', label: 'Kantor Pusat Jakarta', children: [{ value: 'WH-JKT-01', label: 'Gudang ATK' }] },
    ],
  },
  {
    value: 'AAP',
    label: 'PT Agro Asri Perkasa',
    children: [
      {
        value: 'PLB1',
        label: 'Plant Palembang',
        children: [
          { value: 'WH-PLB-01', label: 'Gudang Bahan Baku' },
          { value: 'WH-PLB-02', label: 'Gudang Sparepart', disabled: true },
        ],
      },
      { value: 'PTK1', label: 'Plant Pontianak', children: [{ value: 'WH-PTK-01', label: 'Gudang Umum' }] },
    ],
  },
  { value: 'MSR', label: 'PT Mitra Sawit Raya', disabled: true, children: [] },
];

/** Cost center tree: any level can be charged (changeOnSelect). */
export const COST_CENTERS = [
  {
    value: 'OPS',
    label: 'Operasional',
    children: [
      { value: 'OPS-PRD', label: 'Produksi', children: [{ value: 'OPS-PRD-MNT', label: 'Pemeliharaan Mesin' }, { value: 'OPS-PRD-QC', label: 'Quality Control' }] },
      { value: 'OPS-LOG', label: 'Logistik' },
    ],
  },
  {
    value: 'SUP',
    label: 'Pendukung',
    children: [
      { value: 'SUP-IT', label: 'Teknologi Informasi' },
      { value: 'SUP-HR', label: 'SDM & Umum' },
      { value: 'SUP-FIN', label: 'Keuangan' },
    ],
  },
];
