/**
 * title: Garis dengan judul
 * title.en: Line with a title
 * description: Divider tanpa isi adalah garis pemisah biasa antar bagian. Dengan isi, judul tampil di garis; titlePlacement menaruhnya di start, center, atau end, dan orientationMargin mengatur jaraknya dari tepi (0 = rata tepi). plain membuat judul berukuran teks biasa, variant mengganti gaya garis.
 * description.en: A Divider with no content is a plain line between sections. With content, a title sits in the line; titlePlacement puts it at the start, center or end, and orientationMargin sets its distance from the edge (0 = flush). plain makes the title body-sized, variant changes the line style.
 * control: titlePlacement = start | center* | end
 * control: variant = solid* | dashed | dotted
 */
import { Divider } from '@/components';

export default function Demo({ titlePlacement = 'center', variant = 'solid' }) {
  return (
    <div className="text-sm">
      <p>Permintaan pembelian dibuat oleh bagian gudang untuk kebutuhan bulan depan.</p>
      <Divider variant={variant} />
      <p>Barang dikirim ke gudang utama paling lambat tanggal 20.</p>
      <Divider titlePlacement={titlePlacement} variant={variant}>
        Data vendor
      </Divider>
      <p>CV Sinar Abadi, termin pembayaran 30 hari.</p>
      <Divider titlePlacement={titlePlacement} variant={variant} plain>
        Catatan tambahan
      </Divider>
      <p>Mohon sertakan sertifikat kalibrasi untuk alat ukur.</p>
      <Divider titlePlacement={titlePlacement === 'center' ? 'start' : titlePlacement} orientationMargin={0} variant={variant}>
        Rata tepi
      </Divider>
    </div>
  );
}
