/** Sample trees for the Tree and TreeSelect demos: organization units, material categories, cost centers. */
import { createIcon } from '@/components';

export const BuildingIcon = createIcon('Building', [
  ['path', { d: 'M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z' }],
  ['path', { d: 'M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2' }],
  ['path', { d: 'M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2' }],
  ['path', { d: 'M10 6h4' }],
  ['path', { d: 'M10 10h4' }],
  ['path', { d: 'M10 14h4' }],
  ['path', { d: 'M10 18h4' }],
]);

export const UsersIcon = createIcon('Users', [
  ['path', { d: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2' }],
  ['circle', { cx: 9, cy: 7, r: 4 }],
  ['path', { d: 'M22 21v-2a4 4 0 0 0-3-3.87' }],
  ['path', { d: 'M16 3.13a4 4 0 0 1 0 7.75' }],
]);

export const FolderIcon = createIcon('Folder', [['path', { d: 'M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z' }]]);

const unit = (key, title, children) => ({ key, title, icon: children ? <BuildingIcon /> : <UsersIcon />, ...(children && { children }) });

/** Organization structure: company > directorate > department. */
export const ORGANIZATION = [
  unit('hq', 'Kantor Pusat Jakarta', [
    unit('fin', 'Direktorat Keuangan', [unit('fin-ap', 'Hutang Usaha'), unit('fin-ar', 'Piutang Usaha'), unit('fin-tax', 'Pajak')]),
    unit('ops', 'Direktorat Operasional', [unit('ops-proc', 'Purchasing'), unit('ops-wh', 'Gudang & Logistik'), unit('ops-qa', 'Quality Control')]),
    unit('hr', 'Direktorat SDM', [unit('hr-rec', 'Rekrutmen'), unit('hr-ga', 'General Affair')]),
  ]),
  unit('riau', 'Regional Sumatra', [unit('riau-mill', 'Cabang Medan'), unit('riau-est', 'Cabang Pekanbaru')]),
  unit('kalbar', 'Regional Kalimantan', [unit('kalbar-est', 'Cabang Pontianak'), { ...unit('kalbar-new', 'Unit Baru (persiapan)'), disabled: true }]),
];

/** Material categories with groups, for checking several at once. */
export const MATERIALS = [
  {
    key: 'it',
    title: 'Perangkat IT',
    children: [
      { key: 'it-laptop', title: 'Laptop & PC' },
      { key: 'it-printer', title: 'Printer & tinta' },
      { key: 'it-net', title: 'Perangkat jaringan' },
    ],
  },
  {
    key: 'safety',
    title: 'Alat Pelindung Diri',
    children: [
      { key: 'safety-helmet', title: 'Helm safety' },
      { key: 'safety-boots', title: 'Sepatu safety' },
      { key: 'safety-gloves', title: 'Sarung tangan' },
    ],
  },
  {
    key: 'equip',
    title: 'Peralatan & perawatan',
    children: [
      {
        key: 'equip-machine',
        title: 'Mesin & peralatan',
        children: [
          { key: 'equip-production', title: 'Mesin produksi' },
          { key: 'equip-electric', title: 'Peralatan listrik' },
        ],
      },
      { key: 'equip-vehicle', title: 'Kendaraan operasional' },
      { key: 'equip-building', title: 'Perawatan gedung', disableCheckbox: true },
    ],
  },
  { key: 'atk', title: 'Alat tulis kantor' },
];

/** Cost centers: company > plant > cost center, titled with code and name. */
export const COST_CENTERS = [
  {
    key: '1000',
    title: '1000 · PT Sierra Niaga',
    children: [
      {
        key: 'P101',
        title: 'P101 · Kantor Pusat',
        children: [
          { key: 'CC-101-10', title: 'CC-101-10 · Produksi' },
          { key: 'CC-101-20', title: 'CC-101-20 · Maintenance' },
          { key: 'CC-101-30', title: 'CC-101-30 · Laboratorium' },
        ],
      },
      {
        key: 'P102',
        title: 'P102 · Cabang Surabaya',
        children: [
          { key: 'CC-102-10', title: 'CC-102-10 · Penjualan' },
          { key: 'CC-102-20', title: 'CC-102-20 · Pemasaran' },
        ],
      },
    ],
  },
  {
    key: '2000',
    title: '2000 · PT Hotel Logistik',
    children: [
      {
        key: 'P201',
        title: 'P201 · Depo Pekanbaru',
        children: [
          { key: 'CC-201-10', title: 'CC-201-10 · Armada' },
          { key: 'CC-201-20', title: 'CC-201-20 · Administrasi' },
        ],
      },
    ],
  },
];
