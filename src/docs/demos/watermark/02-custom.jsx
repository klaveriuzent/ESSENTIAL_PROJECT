/**
 * title: Gaya & gambar
 * title.en: Style & image
 * description: font mengatur warna, ukuran, dan tebal huruf; rotate mengatur kemiringan, gap jarak antar tanda, dan offset menggeser polanya. image memakai gambar (mis. logo PNG/SVG transparan) sebagai pengganti teks, dengan width dan height sebagai ukurannya.
 * description.en: font sets the color, size and weight of the text; rotate sets the tilt, gap the space between marks, and offset shifts the pattern. image uses a picture (e.g. a transparent PNG / SVG logo) instead of text, sized by width and height.
 */
import { Watermark } from '@/components';

const LOGO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 40" fill="none" stroke="#0d6efd" stroke-opacity=".22" stroke-width="2"><rect x="1" y="1" width="38" height="38" rx="9"/><path d="M12 11h16M12 20h12M12 29h16M12 11v18"/><text x="48" y="26" font-family="sans-serif" font-size="14" font-weight="700" fill="#0d6efd" fill-opacity=".22" stroke="none">DRAFT</text></svg>'
  );

function Sheet({ title }) {
  return (
    <div className="flex h-56 flex-col gap-2 p-5">
      <p className="font-medium">{title}</p>
      {[90, 75, 82, 60, 70].map((w, i) => (
        <span key={i} className="h-2.5 rounded-full bg-black/[0.06] dark:bg-white/10" style={{ width: `${w}%` }} />
      ))}
    </div>
  );
}

export default function Demo() {
  return (
    <div className="mx-auto grid max-w-3xl gap-4 sm:grid-cols-2">
      <Watermark
        content="DRAFT"
        rotate={-35}
        gap={[60, 50]}
        offset={[20, 10]}
        font={{ color: 'rgba(220, 53, 69, 0.18)', fontSize: 28, fontWeight: 800 }}
        className="overflow-hidden rounded-lg border border-line bg-surface dark:border-line-dark dark:bg-surface-dark"
      >
        <Sheet title="Kontrak vendor (draf)" />
      </Watermark>
      <Watermark image={LOGO} width={120} height={40} gap={[50, 60]} rotate={-20} className="overflow-hidden rounded-lg border border-line bg-surface dark:border-line-dark dark:bg-surface-dark">
        <Sheet title="Penawaran harga" />
      </Watermark>
    </div>
  );
}
