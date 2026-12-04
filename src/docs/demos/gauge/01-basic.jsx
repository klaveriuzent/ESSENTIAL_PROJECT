/**
 * title: Pemakaian budget
 * title.en: Budget usage
 * description: ranges membagi busur menjadi pita berwarna (to = batas atas tiap pita); warna nilai dan label di bawahnya mengikuti pita tempat nilai berada, jadi statusnya tidak hanya ditunjukkan warna. target memberi penanda di busur. formatter mengatur teks di tengah; size="small" untuk kotak kecil.
 * description.en: ranges splits the arc into colored bands (to = each band's upper end); the value's color and the label under it follow the band it falls in, so the state is not shown by color alone. target puts a marker on the arc. formatter sets the center text; size="small" for small tiles.
 * control: size = default | small
 */
import { Card, ConfigProvider, Gauge } from '@/components';

const ranges = [
  { to: 70, color: 'success', label: 'Aman' },
  { to: 90, color: 'warning', label: 'Waspada' },
  { to: 100, color: 'danger', label: 'Hampir habis' },
];

const pct = (v) => `${v}%`;

export default function Demo({ size = 'default' }) {
  return (
    <ConfigProvider locale={{ global: { lang: 'id-ID', numberLocale: 'id-ID' }, Gauge: { target: 'Target' } }}>
      <div className="mx-auto grid max-w-3xl gap-4 sm:grid-cols-3">
        <Card title="CC-101 Maintenance">
          <Gauge value={64} ranges={ranges} target={85} formatter={pct} title="budget terpakai" size={size} aria-label="Budget CC-101 terpakai" />
        </Card>
        <Card title="CC-205 IT">
          <Gauge value={83} ranges={ranges} target={85} formatter={pct} title="budget terpakai" size={size} aria-label="Budget CC-205 terpakai" />
        </Card>
        <Card title="CC-310 Logistik">
          <Gauge value={96} ranges={ranges} target={85} formatter={pct} title="budget terpakai" size={size} aria-label="Budget CC-310 terpakai" />
        </Card>
      </div>
    </ConfigProvider>
  );
}
