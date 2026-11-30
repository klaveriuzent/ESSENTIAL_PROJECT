// Sample purchase order data shared by the Table demos (57 rows, always the same).
const vendors = ['PT Sinar Jaya', 'CV Maju Bersama', 'PT Teknik Utama', 'PT Global Supply', 'CV Karya Mandiri', 'PT Nusa Indah'];
const items = ['Office Paper A4', 'Safety Helmet', 'Hydraulic Oil', 'Laptop', 'Printer Toner', 'Steel Pipe', 'Work Gloves', 'Cable Tray'];
const statuses = ['Approved', 'Pending', 'Rejected', 'Draft'];

export const orders = Array.from({ length: 57 }, (_, i) => {
  const n = i + 1;
  const date = new Date(2026, 0, 1 + ((n * 5) % 330));
  return {
    key: n,
    poNumber: `PO-2026-${String(n).padStart(4, '0')}`,
    vendor: vendors[(n * 7) % vendors.length],
    item: items[(n * 3) % items.length],
    qty: ((n * 13) % 40) + 1,
    amount: (((n * 7919) % 900) + 50) * 100000,
    date: date.toISOString().slice(0, 10),
    status: statuses[(n * 5) % statuses.length],
    urgent: n % 4 === 0,
  };
});

export const formatRupiah = (v) => `Rp ${v.toLocaleString('id-ID')}`;
export const formatDate = (v) => new Date(v).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
