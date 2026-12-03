/**
 * title: Tombol alat di judul
 * title.en: Header tools
 * description: tools menaruh tombol kecil di kanan judul. collapse melipat isi kartu (collapsed / defaultCollapsed / onCollapse untuk mengaturnya), maximize membuka kartu memenuhi layar (Esc atau klik di luar untuk kembali), reload memanggil onReload (bila mengembalikan Promise, isi kartu menampilkan placeholder sampai selesai), dan close menghapus kartu (onClose dengan e.preventDefault() untuk membatalkan). Elemen lain di dalam tools tampil apa adanya, dan extra tetap bisa dipakai bersama tools.
 * description.en: tools puts small buttons at the right of the header. collapse folds the card body away (collapsed / defaultCollapsed / onCollapse control it), maximize opens the card over the whole window (Esc or a click outside goes back), reload calls onReload (when it returns a Promise, the body shows the placeholder until it settles), and close removes the card (onClose with e.preventDefault() cancels it). Any other element in tools is shown as is, and extra still works next to tools.
 */
import { useState } from 'react';
import { Card, Statistic, Tiny } from '@/components';

const fetchLatest = () => new Promise((resolve) => setTimeout(resolve, 900)); // stands in for an API call

export default function Demo() {
  const [orders, setOrders] = useState([12, 18, 15, 22, 19, 27, 31]);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card
        title="Orders this week"
        tools={['collapse', 'maximize', 'reload', 'close']}
        onReload={async () => {
          await fetchLatest();
          setOrders((list) => [...list.slice(1), Math.round(15 + Math.random() * 20)]);
        }}
      >
        <Statistic title="Today" value={orders.at(-1)} />
        <Tiny.Area data={orders} height={56} className="mt-3" />
      </Card>
      <Card title="Notes" size="small" tools={['collapse', 'close']} defaultCollapsed>
        Vendor visit on Thursday 10:00. Bring the revised quotation for the safety helmets.
      </Card>
    </div>
  );
}
