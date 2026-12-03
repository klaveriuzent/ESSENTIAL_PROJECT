/**
 * title: Ukuran, warna, dan tebal garis
 * title.en: Size, color, and stroke
 * description: Ukuran bisa lewat size atau class Tailwind (size-4). Warna mengikuti warna teks di sekitarnya, jadi cukup class text-success; di mode gelap pasangkan dengan dark:text-success-light (versi lebih terang yang tetap terbaca). Untuk warna inline, color="var(--fg-danger)" berganti sendiri di mode gelap. strokeWidth mengatur tebal garis. Beri aria-label bila ikon berdiri sendiri tanpa teks, mis. di tombol ikon.
 * description.en: Set the size with size or a Tailwind class (size-4). The color follows the surrounding text, so a text-success class is enough; in dark mode pair it with dark:text-success-light (a lighter shade that stays readable). For an inline color, color="var(--fg-danger)" switches by itself in dark mode. strokeWidth sets the line weight. Add an aria-label when an icon stands alone without text, e.g. in an icon button.
 */
import { Button, CheckIcon, CircleAlertIcon, InfoIcon, SearchIcon, Space, Trash2Icon } from '@/components';

export default function Demo() {
  return (
    <Space direction="vertical" size="large">
      <Space size="large" align="center">
        <CheckIcon size={16} />
        <CheckIcon />
        <CheckIcon size={32} />
        <CheckIcon className="size-10" />
      </Space>

      <Space size="large" align="center">
        <CheckIcon className="text-success dark:text-success-light" />
        <CircleAlertIcon className="text-warning" />
        <InfoIcon className="text-primary dark:text-primary-light" />
        <Trash2Icon color="var(--fg-danger)" />
      </Space>

      <Space size="large" align="center">
        <SearchIcon strokeWidth={1} />
        <SearchIcon strokeWidth={1.5} />
        <SearchIcon />
        <SearchIcon strokeWidth={3} />
      </Space>

      <Space>
        <Button icon={<SearchIcon />}>Search</Button>
        <Button danger icon={<Trash2Icon aria-label="Delete" />} />
      </Space>
    </Space>
  );
}
