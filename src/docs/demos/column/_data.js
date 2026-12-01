// Sample purchasing data shared by the chart demos (Column, Line, Pie).
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];

/** Purchase requests per month (one series). */
export const requestsPerMonth = MONTHS.map((month, i) => ({ month, requests: [42, 38, 55, 61, 49, 72][i] }));

/** Purchase requests per month and department (several series). */
const DEPTS = {
  Production: [18, 15, 24, 27, 20, 31],
  Maintenance: [12, 11, 14, 17, 13, 19],
  Office: [7, 6, 9, 8, 9, 12],
  IT: [5, 6, 8, 9, 7, 10],
};
export const requestsByDept = MONTHS.flatMap((month, i) => Object.entries(DEPTS).map(([dept, v]) => ({ month, dept, requests: v[i] })));

/** PO value per month in rupiah. */
export const poValue = MONTHS.map((month, i) => ({ month, value: [412, 389, 530, 604, 488, 715][i] * 1e6 }));

/** Average approval time (days) per month, by approval level; one month has no data yet. */
export const approvalDays = MONTHS.flatMap((month, i) => [
  { month, level: 'Supervisor', days: [1.2, 1.4, 1.1, 1.6, 1.3, 1.0][i] },
  { month, level: 'Manager', days: [2.4, 2.9, 2.2, null, 2.6, 2.1][i] },
  { month, level: 'Director', days: [3.8, 4.1, 3.5, 4.6, 3.9, 3.2][i] },
]);

/** Purchase requests by status this month. */
export const requestsByStatus = [
  { status: 'Approved', count: 38 },
  { status: 'Pending', count: 21 },
  { status: 'Revised', count: 8 },
  { status: 'Rejected', count: 5 },
];

const id = (n) => n.toLocaleString('id-ID', { maximumFractionDigits: 1 });

/** Compact rupiah for axes and tooltips: "Rp 715 jt", "Rp 1,2 M". */
export const rupiah = (v) => (Math.abs(v) >= 1e9 ? `Rp ${id(v / 1e9)} M` : v === 0 ? 'Rp 0' : `Rp ${id(v / 1e6)} jt`);
