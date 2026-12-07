/**
 * title: Atur tampilan kotak dan chip
 * title.en: Style the box and chips
 * description: classNames dan styles mengatur bagian filter pintar: field (kotak isian), input, clear, preview, sentence, mark (kata yang dikenali), chips, chip, examples, example. chipRender menggambar ulang isi chip filter yang dikenali; tombol × tetap ada. Ukuran dan disabled juga bisa datang dari ConfigProvider components, tetapi kalah dari Form di sekitarnya.
 * description.en: classNames and styles style the smart filter's parts: field (the input box), input, clear, preview, sentence, mark (recognized words), chips, chip, examples, example. chipRender redraws a recognized-filter chip's content; the × button stays. Size and disabled can also come from ConfigProvider components, but a surrounding Form wins over them.
 */
import { SmartFilter } from '@/components';
import { DEMO_NOW, FIELDS, ID_TEXTS } from './_fields.js';

export default function Demo() {
  return (
    <SmartFilter
      fields={FIELDS}
      now={DEMO_NOW}
      locale={ID_TEXTS}
      defaultValue="PO di atas 50 juta status menunggu"
      classNames={{
        field: 'rounded-full pl-4',
        mark: 'bg-warning/20 decoration-warning',
        chip: 'rounded-md',
      }}
      styles={{ preview: { paddingLeft: 16 } }}
      chipRender={(filter, { text }) => <span className="font-medium">{text}</span>}
    />
  );
}
