/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian tanda tangan: root, canvas, line (garis tanda tangan), placeholder, toolbar, undo, clear. penColor dan strokeWidth mengatur warna dan tebal tinta.
 * description.en: classNames and styles style the signature parts: root, canvas, line (the signing line), placeholder, toolbar, undo, clear. penColor and strokeWidth set the ink color and width.
 */
import { Signature } from '@/components';

export default function Demo() {
  return (
    <div className="max-w-md">
      <Signature
        height={180}
        penColor="#1d4ed8"
        strokeWidth={3}
        className="rounded-xl border-2"
        classNames={{ line: 'border-solid border-blue-200', placeholder: 'text-blue-400', toolbar: 'top-3 right-3' }}
        placeholder="Signature of the receiving officer"
      />
    </div>
  );
}
