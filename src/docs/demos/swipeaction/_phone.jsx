/** A phone-sized frame for the mobile demos: status bar, app bar, and a positioned screen area. */
export function Phone({ title, action, children }) {
  return (
    <div className="relative mx-auto flex h-[620px] w-[340px] max-w-full flex-col overflow-hidden rounded-[2.25rem] border-[10px] border-neutral-900 bg-page shadow-xl dark:border-neutral-700 dark:bg-page-dark">
      <div className="flex h-7 shrink-0 items-center justify-between bg-primary px-5 text-[11px] font-semibold text-white">
        <span>09:41</span>
        <span className="h-4 w-20 rounded-full bg-neutral-900/90" aria-hidden="true" />
        <span aria-hidden="true">5G ▮▮▮</span>
      </div>
      <div className="flex h-12 shrink-0 items-center gap-2 bg-primary px-4 text-white">
        <h3 className="min-w-0 flex-1 truncate text-base font-semibold">{title}</h3>
        {action}
      </div>
      {/* screen: positioned so sheets rendered in place fill it */}
      <div className="relative min-h-0 flex-1">{children}</div>
    </div>
  );
}

export const rupiah = (v) => `Rp ${v.toLocaleString('id-ID')}`;

export const APPROVALS = [
  { id: 'PO-2026-000123', vendor: 'PT Sinar Komputindo', item: 'Laptop kerja 14" × 10', amount: 124_500_000, sla: '2 jam lagi', urgent: true, requester: 'Rina Wijaya', plant: 'Jakarta' },
  { id: 'PR-2026-004581', vendor: 'CV Aman Jaya Safety', item: 'Helm safety kelas E × 120', amount: 22_200_000, sla: '1 hari lagi', urgent: false, requester: 'Budi Santoso', plant: 'Bekasi' },
  { id: 'PO-2026-000131', vendor: 'PT Mitra Stationery', item: 'Paket ATK kantor × 40', amount: 18_000_000, sla: '3 hari lagi', urgent: false, requester: 'Sari Lestari', plant: 'Medan' },
  { id: 'PO-2026-000140', vendor: 'PT Daya Teknik', item: 'Sparepart genset 500 kVA', amount: 87_350_000, sla: '5 jam lagi', urgent: true, requester: 'Agus Pratama', plant: 'Binjai' },
  { id: 'PR-2026-004602', vendor: 'PT Sinar Komputindo', item: 'Printer laser A4 × 3', amount: 9_600_000, sla: '2 hari lagi', urgent: false, requester: 'Dewi Anggraini', plant: 'Jakarta' },
  { id: 'PO-2026-000152', vendor: 'PT Logistik Nusantara', item: 'Jasa angkut alat berat', amount: 46_000_000, sla: '4 hari lagi', urgent: false, requester: 'Hendra Gunawan', plant: 'Pekanbaru' },
];
