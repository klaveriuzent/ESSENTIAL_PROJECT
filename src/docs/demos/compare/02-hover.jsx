/**
 * title: Mengikuti kursor
 * title.en: Following the pointer
 * description: trigger="hover" membuat pembatas mengikuti kursor tanpa perlu diseret, cocok untuk perbandingan cepat seperti revisi desain atau foto sebelum dan sesudah perbaikan. Pada mode bawaan (drag) isi tetap bisa diklik dan digeser, mis. peta yang bisa di-zoom; pada mode hover pembatas ikut bergerak setiap kursor lewat. Isi before dan after boleh berupa elemen apa saja.
 * description.en: trigger="hover" makes the divider follow the pointer with no dragging, good for a quick comparison such as a design revision or a photo before and after a repair. In the default mode (drag) the content stays clickable and draggable, e.g. a zoomable map; in hover mode the divider moves whenever the pointer passes. before and after may be any elements.
 */
import { Compare } from '@/components';

function Invoice({ revised }) {
  const rows = revised
    ? [['Pupuk NPK 50 kg', '40 sak', 'Rp 18.400.000'], ['Ongkos angkut', '1 rit', 'Rp 1.250.000'], ['Diskon', '', '- Rp 920.000']]
    : [['Pupuk NPK 50 kg', '40 sak', 'Rp 18.400.000'], ['Ongkos angkut', '2 rit', 'Rp 2.500.000']];
  return (
    <div className={`h-full px-6 pt-10 pb-6 ${revised ? 'bg-emerald-50 text-emerald-950' : 'bg-amber-50 text-amber-950'}`}>
      <div className="mb-1 text-xs font-semibold tracking-wide uppercase opacity-70">{revised ? 'Revisi 2' : 'Revisi 1'}</div>
      <div className="mb-4 text-lg font-semibold">Penawaran CV Sinar Abadi</div>
      <table className="w-full text-sm" aria-label={revised ? 'Rincian revisi 2' : 'Rincian revisi 1'}>
        <tbody>
          {rows.map(([item, qty, total]) => (
            <tr key={item} className="border-b border-black/10">
              <td className="py-2">{item}</td>
              <td className="py-2 text-right">{qty}</td>
              <td className="py-2 text-right tabular-nums">{total}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-4 text-right font-semibold tabular-nums">Total {revised ? 'Rp 18.730.000' : 'Rp 20.900.000'}</div>
    </div>
  );
}

export default function Demo() {
  return (
    <Compare
      trigger="hover"
      defaultValue={40}
      height={290}
      beforeLabel="Revisi 1"
      afterLabel="Revisi 2"
      before={<Invoice />}
      after={<Invoice revised />}
      className="max-w-xl rounded-lg border border-line dark:border-line-dark"
    />
  );
}
