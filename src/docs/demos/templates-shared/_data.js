// Sample purchase request data shared by the page templates (always the same).
export const NOW = Date.UTC(2026, 11, 4, 2, 0, 0);
const HOUR = 36e5;

export const DEPARTMENTS = ['Produksi', 'Gudang', 'IT', 'Keuangan', 'HRD', 'Maintenance'];
export const STATUSES = { Draft: 'default', Diajukan: 'processing', Disetujui: 'success', Ditolak: 'error', Revisi: 'warning' };
const PEOPLE = ['Budi Santoso', 'Sari Dewi', 'Andi Pratama', 'Dewi Lestari', 'Rudi Hartono', 'Maya Sari', 'Agus Salim'];
const TITLES = ['ATK kantor kuartal 1', 'Perawatan AC kantor', 'Laptop staf baru', 'Seragam kerja', 'Perlengkapan renovasi', 'Helm & sepatu safety', 'Toner printer', 'Kabel dan tray', 'Kursi ruang rapat'];
const STATUS_LIST = Object.keys(STATUSES);

export const REQUESTS = Array.from({ length: 36 }, (_, i) => {
  const n = 160 - i;
  const status = STATUS_LIST[(i * 3 + 1) % STATUS_LIST.length];
  // deadlines spread from a few hours overdue to almost two days left
  const deadline = NOW + (((i * 11) % 44) - 8) * HOUR;
  const submitted = deadline - 48 * HOUR - (i % 3) * 24 * HOUR;
  return {
    key: `PR-2026-${String(n).padStart(4, '0')}`,
    number: `PR-2026-${String(n).padStart(4, '0')}`,
    title: TITLES[i % TITLES.length],
    requester: PEOPLE[(i * 5) % PEOPLE.length],
    department: DEPARTMENTS[(i * 7) % DEPARTMENTS.length],
    amount: (((i * 7919) % 480) + 12) * 250000,
    date: new Date(submitted).toISOString().slice(0, 10),
    submitted,
    deadline,
    status,
  };
});

/** Indonesian texts for SlaBadge. */
export const SLA_ID = {
  left: (d) => `sisa ${d}`,
  overdue: (d) => `terlambat ${d}`,
  doneEarly: (d) => `selesai ${d} lebih cepat`,
  doneOnTime: 'selesai tepat waktu',
  doneLate: (d) => `selesai terlambat ${d}`,
  due: 'Batas',
  // hari, jam, menit, detik
  units: { d: 'h', h: 'j', m: 'm', s: 'd' },
  lang: 'id',
};

export const rupiah = (v) => `Rp ${Math.round(v).toLocaleString('id-ID')}`;
export const shortRupiah = (v) => (v >= 1e9 ? `Rp ${(v / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 })} M` : `Rp ${(v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`);
export const formatDate = (v) => new Date(v).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });

export const MONTHS = ['Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const SPEND_BY_MONTH = MONTHS.flatMap((month, i) => [
  { month, type: 'PR diajukan', value: [612, 580, 701, 688, 745, 512][i] * 1e6 },
  { month, type: 'PO terbit', value: [540, 522, 650, 610, 702, 430][i] * 1e6 },
]);
export const PR_BY_STATUS = [
  { status: 'Disetujui', count: 86 },
  { status: 'Diajukan', count: 24 },
  { status: 'Revisi', count: 9 },
  { status: 'Ditolak', count: 6 },
];
export const BUDGETS = [
  { department: 'Produksi', used: 1.42e9, total: 1.8e9 },
  { department: 'Maintenance', used: 0.91e9, total: 1.0e9 },
  { department: 'IT', used: 0.38e9, total: 0.6e9 },
  { department: 'Gudang', used: 0.22e9, total: 0.4e9 },
];
export const WEEKLY_PR = [31, 28, 35, 33, 40, 38, 36, 44, 41, 47, 45, 52];
export const WEEKLY_APPROVAL_HOURS = [30, 28, 31, 26, 24, 25, 22, 21, 23, 19, 18, 17];
