/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: className / style mengenai kartu yang muncul (juga popupClassName / popupStyle), sedangkan classNames dan styles mengatur bagian di dalamnya (root, arrow, title, content). Panah dan isi ikut warna latar kartu. Tiap bagian bertanda data-slot (popover, popover-title, popover-content, popover-arrow). arrow={false} menyembunyikan panah.
 * description.en: className / style reach the popup card (so do popupClassName / popupStyle), while classNames and styles style the parts inside it (root, arrow, title, content). The arrow and the content take the card background. Every part carries data-slot (popover, popover-title, popover-content, popover-arrow). arrow={false} hides the arrow.
 */
import { Button, Popover, Space } from '@/components';

export default function Demo() {
  return (
    <Space wrap>
      <Popover
        title="CV Beta Mandiri"
        content="Pemasok printer toner dan kertas A4. Rata-rata kirim 3 hari."
        className="max-w-64"
        classNames={{ title: 'rounded-t-lg bg-primary text-white', content: 'text-xs' }}
      >
        <Button>Judul berwarna</Button>
      </Popover>
      <Popover title="Tanpa panah" content="Kotak lebih rapat." arrow={false} classNames={{ title: 'py-1.5', content: 'py-2' }} styles={{ root: { minWidth: 140 } }}>
        <Button>Rapat, tanpa panah</Button>
      </Popover>
    </Space>
  );
}
