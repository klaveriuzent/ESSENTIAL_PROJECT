/**
 * title: Atur tampilan gelembung
 * title.en: Style the bubble
 * description: className dan style mengenai gelembung petunjuk itu sendiri (juga popupClassName / popupStyle), dan classNames.arrow mengatur panahnya. Panah ikut warna gelembung, jadi cukup ubah latar gelembung. color menerima nama warna tema atau warna CSS apa saja, dan arrow={false} menyembunyikan panah. Gelembung bertanda data-slot="tooltip" dan panahnya "tooltip-arrow".
 * description.en: className and style reach the hint bubble itself (so do popupClassName / popupStyle), and classNames.arrow styles its arrow. The arrow takes the bubble color, so changing the bubble background is enough. color takes a theme color name or any CSS color, and arrow={false} hides the arrow. The bubble carries data-slot="tooltip" and its arrow "tooltip-arrow".
 */
import { Button, Space, Tooltip } from '@/components';

export default function Demo() {
  return (
    <Space wrap>
      <Tooltip title="Stok tinggal 4 unit" className="rounded-full bg-danger px-3 text-sm">
        <Button>Kelas di className</Button>
      </Tooltip>
      <Tooltip title="Disetujui oleh Budi" color="#0f766e" styles={{ root: { maxWidth: 160 } }}>
        <Button>Warna CSS</Button>
      </Tooltip>
      <Tooltip title="Tanpa panah" arrow={false} classNames={{ root: 'bg-surface text-ink ring-1 ring-line dark:bg-surface-dark dark:text-ink-dark' }}>
        <Button>Terang, tanpa panah</Button>
      </Tooltip>
    </Space>
  );
}
