/** Catalog items with a drawn "photo" each, for the Carousel gallery demo. */
import { PrinterIcon, createIcon } from '@/components';

const LaptopIcon = createIcon('Laptop', [['path', { d: 'M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16' }]]);

const HardHatIcon = createIcon('HardHat', [
  ['path', { d: 'M10 10V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5' }],
  ['path', { d: 'M14 6a6 6 0 0 1 6 6v3' }],
  ['path', { d: 'M4 15v-3a6 6 0 0 1 6-6' }],
  ['rect', { x: 2, y: 15, width: 20, height: 4, rx: 1 }],
]);

const PackageIcon = createIcon('Package', [
  ['path', { d: 'M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z' }],
  ['path', { d: 'M12 22V12' }],
  ['path', { d: 'm3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7' }],
  ['path', { d: 'm7.5 4.27 9 5.15' }],
]);

// Full class strings (not built from parts) so Tailwind finds them.
export const ITEMS = [
  {
    name: 'Laptop kerja 14"',
    code: 'MAT-100231',
    price: 12_450_000,
    vendor: 'PT Sinar Komputindo',
    stock: 8,
    icon: LaptopIcon,
    photo: 'from-sky-100 to-sky-200 text-sky-700 dark:from-sky-950 dark:to-sky-900 dark:text-sky-300',
  },
  {
    name: 'Helm safety kelas E',
    code: 'MAT-204115',
    price: 185_000,
    vendor: 'CV Aman Jaya Safety',
    stock: 120,
    icon: HardHatIcon,
    photo: 'from-amber-100 to-amber-200 text-amber-700 dark:from-amber-950 dark:to-amber-900 dark:text-amber-300',
  },
  {
    name: 'Printer laser A4',
    code: 'MAT-100587',
    price: 3_200_000,
    vendor: 'PT Sinar Komputindo',
    stock: 3,
    icon: PrinterIcon,
    photo: 'from-violet-100 to-violet-200 text-violet-700 dark:from-violet-950 dark:to-violet-900 dark:text-violet-300',
  },
  {
    name: 'Paket ATK kantor',
    code: 'MAT-300042',
    price: 450_000,
    vendor: 'PT Mitra Stationery',
    stock: 40,
    icon: PackageIcon,
    photo: 'from-emerald-100 to-emerald-200 text-emerald-700 dark:from-emerald-950 dark:to-emerald-900 dark:text-emerald-300',
  },
];

export const rupiah = (v) => `Rp ${v.toLocaleString('id-ID')}`;
