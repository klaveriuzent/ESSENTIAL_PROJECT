/**
 * title: Ikon
 * title.en: Icons
 * description: icons mengganti ikon yang digambar di dalam komponen, per nama ikon bawaan (ChevronDown, X, Calendar, ...), termasuk di popup Select dan DatePicker. Pengganti adalah komponen yang menerima props yang sama dengan ikon bawaan (className, size, strokeWidth, aria-hidden). Contoh ini memakai ikon solid buatan sendiri; ikon dari set mana pun bisa dipakai. Prop ikon milik komponen (suffixIcon, expandIcon, closeIcon, ...) tetap menang.
 * description.en: icons replaces the icons drawn inside the components, per built-in icon name (ChevronDown, X, Calendar, ...), popups of Select and DatePicker included. A replacement is a component that takes the same props as a built-in icon (className, size, strokeWidth, aria-hidden). This example uses home-made solid icons; icons from any set work. A component's own icon props (suffixIcon, expandIcon, closeIcon, ...) still win.
 * control: custom = boolean on
 */
import { Alert, Collapse, ConfigProvider, DatePicker, Pagination, Select, Tag } from '@/components';

/** A filled icon on a 24x24 grid; ignores strokeWidth, like any solid icon set would. */
function solid(name, d) {
  function SolidIcon({ size = 24, color = 'currentColor', strokeWidth: _strokeWidth, ...rest }) {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true" {...rest}>
        <path d={d} fillRule="evenodd" />
      </svg>
    );
  }
  SolidIcon.displayName = name;
  return SolidIcon;
}

// defined once, outside the component, so they stay the same between renders
const SOLID = {
  ChevronDown: solid('ChevronDown', 'M6 9h12l-6 7z'),
  ChevronUp: solid('ChevronUp', 'M6 15h12l-6-7z'),
  ChevronLeft: solid('ChevronLeft', 'M15 6v12l-7-6z'),
  ChevronRight: solid('ChevronRight', 'M9 6v12l7-6z'),
  ChevronsLeft: solid('ChevronsLeft', 'M12 6v12l-7-6zM19 6v12l-7-6z'),
  ChevronsRight: solid('ChevronsRight', 'M5 6v12l7-6zM12 6v12l7-6z'),
  Check: solid('Check', 'M9.5 15.6 5.4 11.5 3.6 13.3l5.9 5.9L20.4 8.3l-1.8-1.8z'),
  X: solid('X', 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20m3.5 5.1L12 10.6 8.5 7.1 7.1 8.5l3.5 3.5-3.5 3.5 1.4 1.4 3.5-3.5 3.5 3.5 1.4-1.4-3.5-3.5 3.5-3.5z'),
  CircleX: solid('CircleX', 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20m3.5 5.1L12 10.6 8.5 7.1 7.1 8.5l3.5 3.5-3.5 3.5 1.4 1.4 3.5-3.5 3.5 3.5 1.4-1.4-3.5-3.5 3.5-3.5z'),
  Calendar: solid('Calendar', 'M7 2h2v2h6V2h2v2h2a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2zM5 10v9h14v-9z'),
  Info: solid('Info', 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20m-1 9v6h2v-6zm0-4v2h2V7z'),
};

const SATUAN = ['unit', 'pcs', 'box', 'lusin'].map((v) => ({ value: v, label: v }));

export default function Demo({ custom = true }) {
  return (
    <ConfigProvider icons={custom ? SOLID : undefined}>
      <div className="mx-auto grid max-w-xl gap-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Select aria-label="Satuan" placeholder="Satuan" defaultValue="pcs" options={SATUAN} />
          <DatePicker aria-label="Tanggal kirim" />
        </div>
        <Alert showIcon closable message="PR-2026-0142 menunggu persetujuan kepala divisi." />
        <Collapse
          defaultActiveKey={['1']}
          items={[
            { key: '1', label: 'Syarat pembayaran', children: 'Pembayaran 30 hari setelah barang diterima dan faktur lengkap.' },
            { key: '2', label: 'Syarat pengiriman', children: 'Barang dikirim ke gudang pusat, ongkos kirim ditanggung pemasok.' },
          ]}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <Tag closable>Mendesak</Tag>
            <Tag closable>Gudang pusat</Tag>
          </div>
          <Pagination total={120} defaultCurrent={3} />
        </div>
      </div>
    </ConfigProvider>
  );
}
