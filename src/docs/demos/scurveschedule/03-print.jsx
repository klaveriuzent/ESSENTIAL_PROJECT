/**
 * title: Laporan mingguan siap cetak (A3)
 * title.en: Print-ready weekly report (A3)
 * description: SCurveSchedule di dalam PrintLayout size="A3" orientation="landscape": kop kontraktor, nomor dan periode laporan, jadwal dengan kurva S, kotak tanda tangan pelaksana, konsultan pengawas, dan pemilik, serta nomor halaman. fit memperkecil seluruh jadwal (tabel dan kurva) supaya muat selebar kertas, jadi yang tercetak sama dengan yang terlihat. Tombol Cetak hanya mencetak lembar ini; kertasnya tetap terang di mode gelap. Unduh Excel memberi file berwarna dengan rumus, siap cetak A3.
 * description.en: SCurveSchedule inside PrintLayout size="A3" orientation="landscape": the contractor's letterhead, report number and period, the schedule with its S-curve, signature boxes for the site manager, the supervising consultant and the owner, and page numbers. fit scales the whole schedule (table and curve) to the width of the paper, so the printout matches what you see. The Print button prints only this sheet; the paper stays light in dark mode. Download Excel gives a colored file with formulas, ready to print on A3.
 * iframe: 900
 */
import { ConfigProvider, PrintLayout, SCurveSchedule, idID } from '@/components';
import { LOCALE } from '../printlayout/_company.jsx';
import { baseline, items, milestones, options, today } from './_project.js';

const CONTRACTOR = {
  name: 'PT Romeo Konstruksi Mandiri',
  address: 'Jl. Sisingamangaraja No. 120, Medan 20217\nSumatera Utara, Indonesia',
  contact: 'Telp. (061) 788 2040 · proyek@romeo-konstruksi.example',
  logo: (
    <svg viewBox="0 0 48 48" className="size-12 shrink-0" aria-hidden="true">
      <rect width="48" height="48" rx="10" fill="#1e3a8a" />
      <path d="M10 36 24 12l14 24Z" fill="#fbbf24" />
      <path d="M17 36h14" stroke="#1e3a8a" strokeWidth="3" strokeLinecap="round" />
    </svg>
  ),
};

export default function Demo() {
  return (
    <ConfigProvider locale={idID}>
      <PrintLayout
        size="A3"
        orientation="landscape"
        margin="10mm"
        company={CONTRACTOR}
        title="LAPORAN KEMAJUAN MINGGUAN"
        number="LM/GKU/014/2027"
        meta={[
          { label: 'Proyek', value: 'Pembangunan gudang Kebun Utara' },
          { label: 'Pemilik', value: 'PT Quebec Niaga Lestari' },
          { label: 'Minggu ke', value: '14 (10 – 16 Apr 2027)' },
        ]}
        signatures={[
          { role: 'Dibuat oleh', name: 'Andi Pratama', title: 'Pelaksana lapangan' },
          { role: 'Diperiksa oleh', name: 'Ir. Hendra Wijaya', title: 'Konsultan pengawas' },
          { role: 'Disetujui oleh', name: 'Siti Rahmawati', title: 'Wakil pemilik' },
        ]}
        footerNote="LM/GKU/014/2027"
        locale={LOCALE}
      >
        <SCurveSchedule
          items={items}
          {...options}
          today={today}
          baseline={baseline}
          milestones={milestones}
          fit
          exportable={{ fileName: 'laporan-mingguan-14', title: 'Pembangunan gudang Kebun Utara', subtitle: 'Laporan kemajuan minggu ke-14 (10 – 16 Apr 2027)' }}
        />
      </PrintLayout>
    </ConfigProvider>
  );
}
