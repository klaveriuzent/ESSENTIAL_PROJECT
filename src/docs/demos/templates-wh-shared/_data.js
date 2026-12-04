// Sample warehouse data shared by the warehouse page templates (always the same).
export const NOW = Date.UTC(2026, 11, 4, 2, 0, 0);
const DAY = 864e5;

/** Warehouses and their racks, as TreeSelect nodes: warehouse > rack. */
export const WAREHOUSES = [
  { key: 'GP', title: 'Gudang Pusat', racks: ['A', 'B', 'C', 'D'], address: 'Jl. Industri Raya No. 12, Bekasi' },
  { key: 'JKT', title: 'Gudang Cabang Jakarta', racks: ['A', 'B'], address: 'Jl. Pergudangan Timur Blok C-7, Jakarta Utara' },
  { key: 'SBY', title: 'Gudang Cabang Surabaya', racks: ['A', 'B', 'C'], address: 'Jl. Margomulyo Indah No. 40, Surabaya' },
];
export const warehouseName = (key) => WAREHOUSES.find((w) => w.key === key)?.title ?? key;
export const LOCATION_TREE = WAREHOUSES.map((w) => ({
  key: w.key,
  title: w.title,
  children: w.racks.map((r) => ({ key: `${w.key}-${r}`, title: `${w.title} · Rak ${r}` })),
}));

export const CATEGORIES = ['Bahan baku', 'Kemasan', 'Barang jadi', 'Perlengkapan', 'ATK'];
const NAMES = [
  ['Barang', 'Barang jadi', 'Pcs'],
  ['Material', 'Bahan baku', 'Kg'],
  ['Kemasan', 'Kemasan', 'Box'],
  ['Perlengkapan', 'Perlengkapan', 'Set'],
  ['Kertas', 'ATK', 'Rim'],
  ['Label', 'Kemasan', 'Rol'],
];
const LETTERS = 'ABCDEFGH';

/** Stock items: 60 lines spread over three warehouses. available = onHand - reserved. */
export const ITEMS = Array.from({ length: 60 }, (_, i) => {
  const [base, category, unit] = NAMES[i % NAMES.length];
  const wh = WAREHOUSES[i % 7 < 4 ? 0 : i % 7 < 6 ? 1 : 2];
  const rack = wh.racks[(i * 3) % wh.racks.length];
  const min = [20, 50, 10, 100, 40, 25][i % 6];
  // most lines are comfortable, every few is low, a couple are out
  const onHand = i % 13 === 4 ? 0 : i % 7 === 2 ? Math.round(min * 0.6) + (i % 4) : min + ((i * 37) % 260);
  const reserved = Math.min(Math.floor(onHand / 2), (i * 13) % 30);
  return {
    key: `BRG-${String(1001 + i)}`,
    code: `BRG-${String(1001 + i)}`,
    name: `${base} ${LETTERS[i % LETTERS.length]}-${String((i % 40) + 1).padStart(2, '0')}`,
    category,
    unit,
    warehouse: wh.key,
    rack: `${wh.key}-${rack}`,
    bin: `${rack}-${String((i % 6) + 1).padStart(2, '0')}-${String((i % 4) + 1).padStart(2, '0')}`,
    onHand,
    reserved,
    available: onHand - reserved,
    min,
    cost: [18500, 42000, 7500, 125000, 56000, 23000, 9800][i % 7],
    lastMove: NOW - ((i * 5) % 30) * DAY,
  };
});

/** 'out' | 'low' | 'ok' from the available quantity against the minimum. */
export const stockLevel = (item) => (item.available <= 0 ? 'out' : item.available < item.min ? 'low' : 'ok');
export const LEVELS = {
  ok: { label: 'Aman', color: 'success' },
  low: { label: 'Stok rendah', color: 'warning' },
  out: { label: 'Habis', color: 'error' },
};

export const PEOPLE = ['Dimas Wicaksono', 'Lina Marlina', 'Yusuf Hidayat', 'Fitri Handayani', 'Bayu Saputra', 'Wulan Sari'];
export const qty = (v) => (v == null || v === '' ? '-' : Number(v).toLocaleString('id-ID'));
export const signed = (v) => (v > 0 ? `+${qty(v)}` : qty(v));
export const rupiah = (v) => `${v < 0 ? '-' : ''}Rp ${Math.abs(Math.round(v)).toLocaleString('id-ID')}`;
export const formatDate = (v) => new Date(v).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
export const DAY_MS = DAY;
