/**
 * title: Progres proyek dari Gantt
 * title.en: Project progress from a Gantt
 * description: sCurveFromTasks() membuat data kurva S dari task Gantt yang sama: bobot setiap task (weight, bawaannya lama hari) dibagi rata ke hari-harinya untuk rencana, dan bobot × progress untuk realisasi sampai hari ini. Ringkasan di atas grafik menunjukkan realisasi, rencana, dan seberapa terlambat; garis merah menandai hari ini. Di contoh ini "hari ini" dikunci pada 11 Desember 2026; ConfigProvider dengan locale idID memberi teks dan format angka Indonesia.
 * description.en: sCurveFromTasks() makes the S-curve data from the same Gantt tasks: each task's weight (by default its length in days) spread over its days for the plan, and weight × progress for the actual up to today. The summary above the chart shows the actual, the plan and how far behind; the red line marks today. In this example "today" is fixed at 11 December 2026; ConfigProvider with the idID locale gives Indonesian texts and number format.
 * control: step = week* | month
 */
import { ConfigProvider, SCurve, idID, sCurveFromTasks } from '@/components';

// the tasks of the Gantt example, with a weight (share of the cost) on the bigger ones
const tasks = [
  { name: 'Susun spesifikasi perangkat', start: '2026-11-16', end: '2026-11-24', progress: 1 },
  { name: 'Persetujuan budget', start: '2026-11-25', end: '2026-11-30', progress: 1 },
  { name: 'RFQ ke 4 vendor', start: '2026-12-01', end: '2026-12-08', progress: 0.8 },
  { name: 'Evaluasi penawaran', start: '2026-12-09', end: '2026-12-15', progress: 0.2 },
  { name: 'Negosiasi harga', start: '2026-12-16', end: '2026-12-19', progress: 0 },
  { name: 'Produksi di pabrik', start: '2026-12-23', end: '2027-01-22', progress: 0, weight: 60 },
  { name: 'Pengiriman ke Cabang Surabaya', start: '2027-01-25', end: '2027-02-05', progress: 0, weight: 15 },
  { name: 'Instalasi & uji coba', start: '2027-02-08', end: '2027-02-12', progress: 0, weight: 10 },
];

const short = (d) => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const month = (d) => d.toLocaleDateString('id-ID', { month: 'short', year: 'numeric', timeZone: 'UTC' });

export default function Demo({ step = 'week' }) {
  const data = sCurveFromTasks(tasks, { step, today: '2026-12-11', label: step === 'month' ? month : short });
  return (
    <ConfigProvider locale={idID}>
      <SCurve data={data} aria-label="Kurva S proyek pengadaan" />
    </ConfigProvider>
  );
}
