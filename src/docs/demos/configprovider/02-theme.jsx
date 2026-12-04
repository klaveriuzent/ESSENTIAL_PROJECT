/**
 * title: Warna tema
 * title.en: Theme colors
 * description: theme mengganti warna untuk bagian yang dibungkusnya saja, mis. satu modul atau satu perusahaan. Popup yang dibuka dari dalamnya (daftar Select, kalender DatePicker) ikut memakai warna yang sama walau dirender di luar. Warna versi terang untuk mode gelap dihitung otomatis. Untuk seluruh aplikasi, pakai halaman Theme Builder.
 * description.en: theme changes the colors of what it wraps only, e.g. one module or one company. Popups opened from inside (the Select list, the DatePicker calendar) use them too, although they render elsewhere. The light shades for dark mode are worked out for you. For the whole app, use the Theme Builder page.
 * control: brand = violet | emerald | maroon | default
 */
import { Button, ConfigProvider, DatePicker, Progress, Select, Slider, Switch, Tag } from '@/components';

const THEMES = {
  violet: { primary: '#6d28d9' },
  emerald: { primary: '#047857', success: '#15803d' },
  maroon: { primary: '#9f1239', danger: '#b91c1c' },
  default: undefined,
};

export default function Demo({ brand = 'violet' }) {
  return (
    <ConfigProvider theme={THEMES[brand]}>
      <div className="mx-auto grid max-w-xl gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="primary">Setujui</Button>
          <Button>Revisi</Button>
          <Button type="link">Lihat PO</Button>
          <Tag color="processing">Diproses</Tag>
          <Switch defaultChecked aria-label="Notifikasi" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            aria-label="Cost center"
            defaultValue="cc-101"
            options={[
              { value: 'cc-101', label: 'CC-101 · Keuangan' },
              { value: 'cc-102', label: 'CC-102 · Pengadaan' },
              { value: 'cc-201', label: 'CC-201 · Maintenance' },
            ]}
          />
          <DatePicker defaultValue="2026-12-18" aria-label="Tanggal kirim" />
        </div>
        <Slider defaultValue={60} aria-label="Progres" />
        <Progress percent={68} />
      </div>
    </ConfigProvider>
  );
}
