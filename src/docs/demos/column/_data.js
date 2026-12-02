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

/** Spend per vendor this year, largest first (a ranking). */
export const spendByVendor = [
  { vendor: 'PT Sinar Jaya', spend: 1240e6 },
  { vendor: 'PT Teknik Utama', spend: 965e6 },
  { vendor: 'CV Maju Bersama', spend: 710e6 },
  { vendor: 'PT Global Supply Indonesia', spend: 528e6 },
  { vendor: 'CV Karya Mandiri', spend: 316e6 },
  { vendor: 'PT Nusa Indah', spend: 184e6 },
];

/** Orders per vendor split by status (several series on a Bar). */
export const ordersByVendor = ['PT Sinar Jaya', 'PT Teknik Utama', 'CV Maju Bersama', 'PT Global Supply'].flatMap((vendor, i) => [
  { vendor, status: 'On time', orders: [42, 35, 28, 19][i] },
  { vendor, status: 'Late', orders: [6, 9, 4, 7][i] },
]);

/** Last 12 weeks of a few numbers, for the tiny charts in Statistic tiles. */
export const weeklyRequests = [31, 28, 35, 33, 40, 38, 36, 44, 41, 47, 45, 52];
export const weeklySpend = [182, 175, 210, 198, 236, 221, 204, 251, 243, 268, 259, 290];
export const weeklyLate = [9, 11, 8, 10, 7, 8, 6, 7, 5, 6, 4, 3];
