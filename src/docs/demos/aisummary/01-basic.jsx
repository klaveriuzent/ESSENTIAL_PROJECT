/**
 * title: Ringkasan PO untuk approver
 * title.en: A PO summary for the approver
 * description: Klik Ringkas: onGenerate dipanggil dengan { signal } dan teksnya tampil sambil mengalir, dengan kursor berkedip. Tombol Stop membatalkan (signal ikut dibatalkan), lalu tombol salin dan buat ulang muncul setelah selesai. Teks boleh memakai markdown ringan (## judul, - / 1. daftar, **tebal**). Komponen ini tidak memanggil layanan apa pun; onGenerate adalah fungsi aplikasi, mis. fetch ke server Anda yang meneruskan ke model AI, dan boleh mengembalikan string, Promise, async iterable, atau ReadableStream (fetch(...).body). Di demo ini teksnya disiapkan dan dialirkan per kata.
 * description.en: Click Summarize: onGenerate is called with { signal } and the text appears as it streams in, with a blinking caret. Stop cancels (the signal is aborted too), and copy and regenerate appear once it is done. The text may use light markdown (## headings, - / 1. lists, **bold**). The component calls no service; onGenerate is the app's function, e.g. a fetch to your server that forwards to an AI model, and may return a string, a Promise, an async iterable or a ReadableStream (fetch(...).body). In this demo the text is prepared and streamed word by word.
 * control: source = stream | promise | error
 */
import { AISummary } from '@/components';
import { PO_SUMMARY, fakeStream } from './_fake.js';

const TEXTS = {
  title: 'Ringkasan AI',
  aiGenerated: 'Dibuat AI',
  intro: 'Ringkas PO ini: isi, nilai, dan hal yang perlu diperhatikan sebelum menyetujui.',
  generate: 'Ringkas',
  regenerate: 'Buat ulang',
  stop: 'Berhenti',
  stopped: 'Dihentikan sebelum selesai.',
  copy: 'Salin',
  copied: 'Tersalin',
  good: 'Membantu',
  bad: 'Kurang membantu',
  thanks: 'Terima kasih atas masukannya.',
  error: 'Ringkasan gagal dibuat.',
  retry: 'Coba lagi',
  writing: 'Menulis ringkasan…',
  disclaimer: 'Dibuat oleh AI dan bisa keliru. Cocokkan angka penting dengan dokumennya.',
};

const SOURCES = {
  stream: ({ signal }) => fakeStream(PO_SUMMARY, signal),
  promise: () => new Promise((r) => setTimeout(() => r(PO_SUMMARY), 900)),
  error: () => new Promise((_, reject) => setTimeout(() => reject(new Error('503')), 900)),
};

export default function Demo({ source = 'stream' }) {
  return (
    <AISummary
      key={source}
      className="mx-auto max-w-2xl"
      onGenerate={SOURCES[source]}
      onFeedback={(value) => console.log('feedback', value)}
      locale={TEXTS}
    />
  );
}
