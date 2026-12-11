/**
 * title: Gelembung
 * title.en: Bubbles
 * description: sizeField menjadikan titik gelembung yang luasnya mengikuti nilai ketiga, di sini nilai belanja setahun. Gelembung besar digambar lebih dulu supaya yang kecil tetap terlihat dan bisa disorot.
 * description.en: sizeField turns the points into bubbles whose area follows a third value, here the yearly spend. Big bubbles are drawn first so the small ones stay visible and can be hovered.
 */
import { Scatter } from '@/components';

const data = [
  { site: 'Gudang Pusat', orders: 420, onTime: 96, spend: 3_800_000_000 },
  { site: 'Kebun Utara', orders: 180, onTime: 88, spend: 1_250_000_000 },
  { site: 'Kebun Selatan', orders: 240, onTime: 91, spend: 1_900_000_000 },
  { site: 'Pabrik A', orders: 310, onTime: 84, spend: 2_600_000_000 },
  { site: 'Pabrik B', orders: 95, onTime: 79, spend: 640_000_000 },
  { site: 'Kantor Cabang', orders: 60, onTime: 98, spend: 210_000_000 },
];
const rupiah = (v) => `Rp ${(v / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 })} M`;

export default function Demo() {
  return (
    <Scatter
      data={data}
      xField="orders"
      yField="onTime"
      sizeField="spend"
      labelField="site"
      size={[6, 30]}
      yAxis={{ max: 100 }}
      meta={{ orders: { alias: 'Jumlah PO' }, onTime: { alias: 'Tepat waktu', formatter: (v) => `${v}%` }, spend: { alias: 'Belanja', formatter: rupiah } }}
      aria-label="Lokasi menurut jumlah PO, ketepatan waktu, dan belanja"
    />
  );
}
